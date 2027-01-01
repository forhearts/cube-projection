/*global mw*/
/**
 * Common.js — libs 资源注入器 + cleanup + rehead + 页面 IndexedDB
 *
 * 自动识别页面中由 {{libs}} 模板输出的 .mw-use-resource 元素，
 * 读取 data-libs（Module:Libs 生成的 JSON，含 js/css URL 列表）并注入。
 *
 * 支持布尔开关（默认 false）：
 *   data-cleanup=true  → 清理旧 head 和正文外壳，保留正文和 clean 指定的元素
 *   data-rehead=true   → 将 {{rehead}} 的声明合并到 head，冲突时采用新值
 *
 * 职责划分（Lua 优先，JS 只做浏览器端必须的事）：
 *   - 资源 URL 生成 / 去重 / 消毒 → Module:Libs（Lua）
 *   - head 内容校验与 HTML 生成 → Module:Rehead（Lua）
 *   - 元素替换的选择器校验与声明属性 → Module:Replace（Lua），内容由 MediaWiki 正常解析
 *   - 本文件只负责：读取 JSON、注入资源、cleanup、把 Lua 生成的 head HTML 插入 DOM、
 *     执行 {{replace}} 的元素替换或原位补充、提供浏览器本地存储 cpDB
 *
 * 性能设计：
 *   - JS 统一走 mw.loader.getScript，交由 RL 管理缓存与去重。
 *   - CSS 用真实 <link> 加载，onload 后才结束 loading。
 *   - 先读取声明，按需清理、合并 head，再注入资源。
 *   - cleanup 逐个移除页面级节点，避免 innerHTML="" 全量重建。
 */
( function () {
	"use strict";

	var LIB_TAG = "data-cp-libs";

	// 使用完整标题（含命名空间），而非显示标题、资源地址或 /wiki/ 路由前缀。
	function pageRoot() {
		var title = mw.config && mw.config.get( "wgPageName" );
		if ( !title ) {
			var path = location.pathname;
			if ( /^\/(?:w\/)?index\.php$/.test( path ) ) {
				title = new URLSearchParams( location.search ).get( "title" );
			} else {
				try {
					title = decodeURIComponent( path.replace( /^\/wiki\//, "/" ) );
				} catch ( e ) {
					return null;
				}
			}
		}
		if ( !title ) {
			return null;
		}
		return title.replace( /^\/+/, "" ).split( "/", 1 )[ 0 ].replace( / /g, "_" ) || "/";
	}

	function createPageDB( root ) {
		var connection;

		// 并发首次调用共用一次打开请求。未使用 cpDB 的页面不触碰 IndexedDB。
		function open() {
			if ( connection ) {
				return connection;
			}
			var pending = new Promise( function ( resolve, reject ) {
				if ( !root || !window.indexedDB ) {
					reject( new Error( "当前页面无法使用 IndexedDB" ) );
					return;
				}
				var request = window.indexedDB.open( "cp:root:" + root, 1 );
				request.onupgradeneeded = function () {
					request.result.createObjectStore( "kv" );
				};
				request.onerror = function () {
					reject( request.error );
				};
				request.onblocked = function () {
					reject( new Error( "IndexedDB 被其他页面阻塞，请关闭旧页面后重试" ) );
				};
				request.onsuccess = function () {
					var db = request.result;
					if ( connection !== pending ) {
						// 已因阻塞报错的请求仍可能稍后成功。
						db.close();
						return;
					}
					db.onversionchange = db.onclose = function () {
						db.close();
						connection = null;
					};
					resolve( db );
				};
			} );
			connection = pending;
			pending.catch( function () {
				connection = null;
			} );
			return pending;
		}

		function transact( mode, send ) {
			return open().then( function ( db ) {
				return new Promise( function ( resolve, reject ) {
					var tx = db.transaction( "kv", mode );
					var request = send( tx.objectStore( "kv" ) );
					// 写请求成功后事务仍可能因配额等原因中止。
					tx.oncomplete = function () {
						resolve( request.result );
					};
					tx.onabort = function () {
						reject( tx.error || new Error( "IndexedDB 事务已中止" ) );
					};
				} );
			} );
		}

		function withKey( key, mode, send ) {
			if ( typeof key !== "string" || !key ) {
				return Promise.reject( new TypeError( "cpDB 的键必须是非空字符串" ) );
			}
			return transact( mode, send );
		}

		return Object.freeze( {
			root: root,
			get: function ( key, fallback ) {
				return withKey( key, "readonly", function ( store ) {
					return store.get( key );
				} ).then( function ( value ) {
					return value === undefined ? fallback : value;
				} );
			},
			set: function ( key, value ) {
				if ( value === undefined ) {
					return Promise.reject( new TypeError( "cpDB 不能保存 undefined" ) );
				}
				return withKey( key, "readwrite", function ( store ) {
					return store.put( value, key );
				} );
			},
			has: function ( key ) {
				return withKey( key, "readonly", function ( store ) {
					return store.count( key );
				} ).then( Boolean );
			},
			delete: function ( key ) {
				return withKey( key, "readwrite", function ( store ) {
					return store.delete( key );
				} );
			},
			keys: function () {
				return transact( "readonly", function ( store ) {
					return store.getAllKeys();
				} );
			},
			clear: function () {
				return transact( "readwrite", function ( store ) {
					return store.clear();
				} );
			}
		} );
	}

	// 比所有并行加载的页面脚本更早就绪，普通页面无需声明 {{libs}}。
	window.cpDB = createPageDB( pageRoot() );

	/**
	 * 分别清理 head 与 body，避免把要保留的 head 元素移进正文。
	 *
	 * 自定义保留：cleanSelectors 为逗号分隔的 CSS 选择器列表（来自 {{libs|clean=...}}）。
	 * 匹配的元素本身会从清理中保留下来，其余全部清除。
	 *
	 * @param {string[]} cleanSelectors 自定义保留选择器列表
	 */
	function cleanup( cleanSelectors ) {
		var head = document.head;
		var body = document.body;
		var content = body.querySelector( ".mw-parser-output" );
		var keep = new Set();
		( cleanSelectors || [] ).forEach( function ( selector ) {
			if ( !selector ) {
				return;
			}
			var nodes = null;
			try {
				nodes = document.querySelectorAll( selector );
			} catch ( e ) {
				mw.log.warn( "[libs] clean 选择器无效: " + selector, e );
				return;
			}
			Array.prototype.forEach.call( nodes, function ( el ) {
				keep.add( el );
			} );
		} );

		// 保留的资源原位不动，避免重新加载。
		Array.prototype.slice.call( head.childNodes ).forEach( function ( node ) {
			if ( !keep.has( node ) && !( node.nodeType === 1 && node.hasAttribute( LIB_TAG ) ) ) {
				head.removeChild( node );
			}
		} );

		if ( !content ) {
			return;
		}
		var chromeInside = content.querySelectorAll( ".mw-editsection, .mw-editsection-like, .mw-revision" );
		Array.prototype.forEach.call( chromeInside, function ( el ) {
			el.parentNode.removeChild( el );
		} );

		// 仅将正文外的额外元素挂回 body，正文内部的匹配项留在原处。
		var extras = [];
		keep.forEach( function ( el ) {
			if ( body.contains( el ) && !el.contains( content ) && !content.contains( el ) ) {
				extras.push( el );
			}
		} );
		while ( body.firstChild ) {
			body.removeChild( body.firstChild );
		}
		body.appendChild( content );
		extras.forEach( function ( el ) {
			if ( !body.contains( el ) ) {
				body.appendChild( el );
			}
		} );
		body.removeAttribute( "class" );
		mw.log( "[libs] cleanup 完成" );
	}

	// 最终 DOM 缺失时才补默认值，避免只改标题时覆盖皮肤的 viewport。
	function ensureHeadDefaults() {
		var head = document.head;
		if ( !head.querySelector( "meta[charset]" ) ) {
			var charset = document.createElement( "meta" );
			charset.setAttribute( "charset", "UTF-8" );
			head.insertBefore( charset, head.firstChild );
		}
		if ( !head.querySelector( 'meta[name="viewport" i]' ) ) {
			var viewport = document.createElement( "meta" );
			viewport.name = "viewport";
			viewport.content = "width=device-width, initial-scale=1";
			head.appendChild( viewport );
		}
	}

	// 仅给有明确身份的元素分配键。普通 style 允许多份并存。
	function headKey( el ) {
		var tag = el.localName;
		if ( tag === "title" ) {
			return tag;
		}
		if ( tag === "meta" ) {
			if ( el.hasAttribute( "charset" ) ) {
				return "meta:charset";
			}
			var attrs = [ "name", "property", "http-equiv", "itemprop" ];
			for ( var i = 0; i < attrs.length; i++ ) {
				var value = el.getAttribute( attrs[ i ] );
				if ( value ) {
					return "meta:" + attrs[ i ] + ":" + value.trim().toLowerCase();
				}
			}
		}
		if ( tag === "link" ) {
			var rel = el.rel.trim().toLowerCase();
			if ( rel === "icon" || rel === "shortcut icon" ) {
				return "link:icon:" + el.media.trim().toLowerCase();
			}
			if ( rel === "ink-game" ) {
				return "link:ink-game";
			}
		}
		return el.id ? tag + "#" + el.id : null;
	}

	function mergeHeadElement( el ) {
		var head = document.head;
		var key = headKey( el );
		Array.prototype.slice.call( head.children ).forEach( function ( old ) {
			if ( key ? headKey( old ) === key : old.isEqualNode( el ) ) {
				head.removeChild( old );
			}
		} );
		head.appendChild( el );
	}

	/**
	 * 把 {{rehead}}（Module:Rehead，Lua）生成的 HTML 合并到现有 head。
	 *
	 * Lua 侧已完成白名单校验与转义；这里用 DOMParser 解析（不执行脚本），
	 * 并做最后一道防线：移除任何 script/iframe/object/embed 与事件属性。
	 *
	 * @param {string} rawHtml .mw-rehead 文本节点中的 HTML
	 */
	function rehead( rawHtml ) {
		// 解析 Lua 生成的 HTML（DOMParser 不执行脚本）
		var doc = null;
		try {
			doc = new DOMParser().parseFromString( rawHtml, "text/html" );
		} catch ( e ) {
			doc = null;
		}
		if ( doc ) {
			// 最后一道防线：移除可执行元素与事件属性（head 与 body 都要处理）
			var FORBIDDEN = { script: 1, iframe: 1, object: 1, embed: 1, foreignobject: 1 };
			var all = doc.querySelectorAll( "*" );
			Array.prototype.forEach.call( all, function ( el ) {
				if ( FORBIDDEN[ el.tagName.toLowerCase() ] ) {
					el.parentNode.removeChild( el );
					return;
				}
				Array.prototype.slice.call( el.attributes ).forEach( function ( attr ) {
					if ( attr.name.toLowerCase().indexOf( "on" ) === 0 ) {
						el.removeAttribute( attr.name );
					}
				} );
			} );
			// DOMParser 将 SVG 放在 body。只合并顶层元素，忽略标签间的空白。
			Array.prototype.forEach.call( doc.querySelectorAll( "head > *, body > *" ), mergeHeadElement );
		}

		mw.log( "[libs] rehead 完成" );
	}

	/**
	 * 处理 {{replace}} 声明（.mw-replace，内容由 MediaWiki 正常解析并消毒）。
	 *
	 * 每个声明独立处理：
	 *   - target 匹配到一个或多个元素：用声明内容替换匹配元素（多个匹配各得一份副本）；
	 *   - 选择器为空、无效或没有匹配：把内容原地展开在声明位置（没有该元素就添加）。
	 *
	 * @return {boolean} 是否存在并处理了声明
	 */
	function applyReplace() {
		var declarations = document.querySelectorAll( ".mw-replace" );
		if ( !declarations.length ) {
			return false;
		}
		Array.prototype.forEach.call( declarations, function ( decl ) {
			if ( !decl.parentNode ) {
				return;
			}
			var target = ( decl.getAttribute( "data-target" ) || "" ).trim();
			var matches = [];
			if ( target ) {
				try {
					matches = document.querySelectorAll( target );
				} catch ( e ) {
					mw.log.warn( "[libs] replace 选择器无效: " + target, e );
				}
			}

			// 先把声明内容收进片段，再记住声明位置并移除声明本身。
			var content = document.createDocumentFragment();
			while ( decl.firstChild ) {
				content.appendChild( decl.firstChild );
			}
			var parent = decl.parentNode;
			var nextSibling = decl.nextSibling;
			parent.removeChild( decl );

			if ( matches.length ) {
				// 目标可能互相嵌套：外层被替换后，内层已脱离文档，跳过。
				Array.prototype.forEach.call( matches, function ( el, index ) {
					if ( !el.parentNode || !document.documentElement.contains( el ) ) {
						return;
					}
					// 最后一个匹配使用原片段，其余克隆。
					var fragment = ( index === matches.length - 1 ) ? content : content.cloneNode( true );
					el.parentNode.replaceChild( fragment, el );
				} );
			} else {
				// 没有匹配的元素：在声明原本位置展开内容，实现“没有就添加”。
				parent.insertBefore(
					content,
					nextSibling && nextSibling.parentNode === parent ? nextSibling : null
				);
			}
		} );
		mw.log( "[libs] replace 完成" );
		return true;
	}

	/**
	 * 注入资源。jsUrl 走 RL getScript，cssUrls 用真实 <link>，
	 * mods（ES module，如 stimulus）用动态 <script type="module"> 加载。
	 * 注意：不能用 import() 语法——MediaWiki 的 JavaScriptMinifier（wikimedia/minify 2.9.0）
	 * 不支持动态 import 表达式，会把整个脚本压缩坏。
	 * 返回 Promise，全部资源加载完毕（含失败）后 resolve，用于结束 loading。
	 *
	 * @param {string[]} jsUrls
	 * @param {string[]} cssUrls
	 * @param {string[]} mods
	 * @param {string[]} esm 自初始化 ES module 的 URL（如 datastar，无需全局变量）
	 * @return {Promise}
	 */
	function inject( jsUrls, cssUrls, mods, esm ) {
		var pending = [];
		( jsUrls || [] ).forEach( function ( url ) {
			if ( typeof url !== "string" || !url ) {
				return;
			}
			// 还原 Module:Libs 为防止 autolink 插入的零宽空格
			url = url.replace( /\u200b/g, "" );
			// getScript 返回 Promise，走 RL 缓存
			pending.push( mw.loader.getScript( url ).catch( function ( err ) {
				mw.log.error( "[libs] 加载 JS 失败: " + url, err );
			} ) );
		} );
		( cssUrls || [] ).forEach( function ( url ) {
			if ( typeof url !== "string" || !url ) {
				return;
			}
			url = url.replace( /\u200b/g, "" );
			pending.push( loadStylesheet( url ) );
		} );
		// ES module：动态创建 <script type="module"> 加载（minifier 安全），
		// 模块内自行把导出挂到 window.Stimulus（见 MediaWiki:Stimulus.js 包装模块）。
		( mods || [] ).forEach( function ( url ) {
			if ( typeof url !== "string" || !url ) {
				return;
			}
			url = url.replace( /\u200b/g, "" );
			pending.push( loadModule( url ) );
		} );
		// 自初始化 ES module（如 datastar）：外链 <script type="module">，onload 后结束
		( esm || [] ).forEach( function ( url ) {
			if ( typeof url !== "string" || !url ) {
				return;
			}
			url = url.replace( /\u200b/g, "" );
			pending.push( loadEsm( url ) );
		} );
		return Promise.all( pending );
	}

	/**
	 * 用动态内联 <script type="module"> 加载 ES module（直接操作 head，无需 import() 语法）。
	 *
	 * 为什么不用 import()：MediaWiki 的 JavaScriptMinifier（wikimedia/minify 2.9.0）
	 * 不支持动态 import 表达式，会把整个 Common.js 压缩坏（页面空白）。
	 * 这里把 import 语句写在字符串里，minifier 不处理字符串内容，
	 * 浏览器以 module 方式执行时合法；模块导出整体挂到 window.Stimulus。
	 *
	 * @param {string} url
	 * @return {Promise}
	 */
	function loadModule( url ) {
		return new Promise( function ( resolve ) {
			var script = document.createElement( "script" );
			script.type = "module";
			// import 语句在字符串中：minifier 安全；module 执行时合法。
			script.textContent =
				'import * as mod from "' + url.replace( /"/g, '\\"' ) + '";' +
				'if ( !window.Stimulus && mod ) { window.Stimulus = mod; }';
			script.setAttribute( LIB_TAG, "1" );
			document.head.appendChild( script );

			// 轮询 window.Stimulus 就绪（module 脚本的 onload 在部分环境下不可靠）
			var tries = 0;
			var timer = setInterval( function () {
				tries++;
				if ( window.Stimulus ) {
					clearInterval( timer );
					resolve();
				} else if ( tries > 60 ) {
					// 5 秒超时（250ms × 60），避免 loading 遮罩卡死
					clearInterval( timer );
					mw.log.error( "[libs] 加载 ES module 超时: " + url );
					resolve();
				}
			}, 250 );
		} );
	}

	/**
	 * 加载 CSS 并等待其加载完成。
	 * 用真实 <link> 而非 mw.loader.load，便于拿到 onload 结束 loading。
	 *
	 * @param {string} url
	 * @return {Promise}
	 */
	function loadStylesheet( url ) {
		return new Promise( function ( resolve ) {
			var link = document.createElement( "link" );
			link.rel = "stylesheet";
			link.href = url;
			link.setAttribute( LIB_TAG, "1" );
			link.onload = function () {
				resolve();
			};
			link.onerror = function () {
				mw.log.error( "[libs] 加载 CSS 失败: " + url );
				resolve();
			};
			document.head.appendChild( link );
		} );
	}

	/**
	 * 显示全屏 loading 遮罩。
	 *
	 * 样式全部内联：cleanup 会清空 head 和 body，
	 * 依赖外部 CSS（如 Common.css/site styles）会被删除，因此必须自带样式。
	 *
	 * @return {HTMLElement} overlay 元素，用于之后移除
	 */
	function showLoading() {
		var style = document.createElement( "style" );
		style.textContent = "@keyframes cp-loading-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}";
		document.head.appendChild( style );

		var overlay = document.createElement( "div" );
		overlay.id = "cp-loading";
		overlay.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:999999;background:#ffffff;display:flex;flex-direction:column;align-items:center;justify-content:center;visibility:visible;";

		var spinner = document.createElement( "div" );
		spinner.style.cssText = "visibility:visible;width:52px;height:52px;border:5px solid #e5e7eb;border-top-color:#3b82f6;border-radius:50%;animation:cp-loading-spin .8s linear infinite;box-sizing:border-box;";

		var label = document.createElement( "div" );
		label.style.cssText = "visibility:visible;margin-top:18px;color:#6b7280;font:14px/1.5 'Segoe UI',system-ui,sans-serif;";
		label.textContent = "正在加载资源…";

		overlay.appendChild( spinner );
		overlay.appendChild( label );
		document.body.appendChild( overlay );
		return overlay;
	}

	function hideLoading( overlay, timer ) {
		clearTimeout( timer );
		if ( overlay && overlay.parentNode ) {
			overlay.parentNode.removeChild( overlay );
		}
	}

	/**
	 * 确保隐藏样式存在。
	 *
	 * cleanup 可能移除 site.styles 里的隐藏规则，
	 * 因此在清理后补一条 JS 生成的 <style>，保证处理阶段页面仍处于隐藏。
	 */
	function ensureHide() {
		if ( document.getElementById( "cp-hide" ) ) {
			return;
		}
		var style = document.createElement( "style" );
		style.id = "cp-hide";
		style.textContent = "html,body{visibility:hidden}body #cp-loading,body #cp-loading *{visibility:visible!important}";
		document.head.appendChild( style );
	}

	/**
	 * 解除加载期隐藏，使页面内容可见。
	 *
	 * 移除 JS 生成的 #cp-hide 样式、带 data-cp-hide 标记的内联隐藏样式，
	 * 并用内联 visibility:visible 覆盖 site.styles 中的隐藏规则。
	 */
	function removeHideCss() {
		var hide = document.getElementById( "cp-hide" );
		if ( hide ) {
			hide.parentNode.removeChild( hide );
		}
		document.body.style.visibility = "visible";
		var els = document.querySelectorAll( "[data-cp-hide]" );
		Array.prototype.forEach.call( els, function ( el ) {
			el.parentNode.removeChild( el );
		} );
	}

	/**
	 * 加载自初始化的 ES module（如 datastar）。
	 *
	 * 与 loadModule 的区别：模块执行时自行扫描 DOM、不需要挂全局变量，
	 * 因此直接用外链 <script type="module" src>，以 onload/onerror 结束等待。
	 *
	 * @param {string} url
	 * @return {Promise}
	 */
	function loadEsm( url ) {
		return new Promise( function ( resolve ) {
			var script = document.createElement( "script" );
			script.type = "module";
			script.src = url;
			script.setAttribute( LIB_TAG, "1" );
			script.onload = function () {
				resolve();
			};
			script.onerror = function () {
				mw.log.error( "[libs] 加载 ES module 失败: " + url );
				resolve();
			};
			document.head.appendChild( script );
		} );
	}

	mw.loader.using( [ "mediawiki.util" ] ).then( function () {
		var nodes = document.querySelectorAll( ".mw-use-resource" );
		if ( !nodes.length ) {
			// 普通页面：无加载任务，仍处理独立的 {{replace}} 声明，然后解除隐藏。
			if ( applyReplace() ) {
				ensureHeadDefaults();
			}
			removeHideCss();
			return;
		}

		var doCleanup = false;
		var doRehead = false;
		var cleanSelectors = [];
		var jsUrls = [];
		var cssUrls = [];
		var modUrls = [];
		var esmUrls = [];
		var seen = {};
		Array.prototype.forEach.call( nodes, function ( node ) {
			if ( node.dataset.cleanup === "true" ) {
				doCleanup = true;
			}
			// 自定义保留选择器（逗号分隔），来自 {{libs|clean=...}}
			if ( node.dataset.clean ) {
				node.dataset.clean.split( "," ).forEach( function ( s ) {
					s = s.trim();
					if ( s ) {
						cleanSelectors.push( s );
					}
				} );
			}
			if ( node.dataset.rehead === "true" ) {
				doRehead = true;
			}
			// data-libs 由 Module:Libs 生成，作为文本节点内容输出：
			// textContent 天然解码实体，且不会被 MediaWiki 属性转义破坏。
			var raw = node.textContent;
			if ( raw ) {
				var data = null;
				try {
					data = JSON.parse( raw );
				} catch ( e ) {
					mw.log.error( "[libs] data-libs JSON 解析失败: ", e );
				}
				if ( data ) {
					( data.js || [] ).forEach( function ( url ) {
						if ( url && !seen[ "js:" + url ] ) {
							seen[ "js:" + url ] = true;
							jsUrls.push( url );
						}
					} );
					( data.mods || [] ).forEach( function ( url ) {
						if ( url && !seen[ "mod:" + ( url.url || url ) ] ) {
							seen[ "mod:" + ( url.url || url ) ] = true;
							if ( typeof url === "object" ) {
								// Module:Libs 以 { url } 对象输出的自初始化 ES module（如 datastar）
								esmUrls.push( url.url );
							} else {
								modUrls.push( url );
							}
						}
					} );
					( data.css || [] ).forEach( function ( url ) {
						if ( url && !seen[ "css:" + url ] ) {
							seen[ "css:" + url ] = true;
							cssUrls.push( url );
						}
					} );
				}
			}
			// 移除模板 span（含 JSON 文本），避免出现在最终页面。
			if ( node.parentNode ) {
				node.parentNode.removeChild( node );
			}
		} );

		// 声明可能位于正文外，清理前先保存其文本。
		var rawHtml = null;
		if ( doRehead ) {
			var reheadNode = document.querySelector( ".mw-rehead" );
			if ( reheadNode ) {
				// HTML 作为文本节点内容；textContent 天然解码实体。
				rawHtml = reheadNode.textContent;
				reheadNode.parentNode.removeChild( reheadNode );
			} else {
				mw.log.warn( "[libs] 页面声明了 rehead=true 但找不到 .mw-rehead" );
			}
		}
		if ( doCleanup ) {
			cleanup( cleanSelectors );
		}
		if ( rawHtml !== null ) {
			rehead( rawHtml );
		}
		var didReplace = applyReplace();
		if ( doCleanup || rawHtml !== null || didReplace ) {
			ensureHeadDefaults();
		}

		// 清理后补回隐藏样式，保证 libs 加载期间页面保持空白。
		// 随后创建 loading 遮罩，加载完成才解除隐藏——顺序上"先盖后显"，杜绝原始页闪现。
		ensureHide();
		var overlay = showLoading();
		var timer = setTimeout( function () {
			removeHideCss();
			hideLoading( overlay, timer );
		}, 15000 );

		return inject( jsUrls, cssUrls, modUrls, esmUrls ).then( function () {
			removeHideCss();
			hideLoading( overlay, timer );
		} );
	} );
} )();
