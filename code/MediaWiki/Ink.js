/*global mw, inkjs*/
/**
 * MediaWiki:Ink.js — Ink 文字冒险游戏 Player(平台可信 Runtime)
 *
 * 由 {{libs|js=inkplayer}} 加载（自动依赖 ink 与 MediaWiki:Ink.css）：
 *   - ink     → inkjs 2.3.0(CDN,UMD,挂到 window.inkjs)
 *   - inkplayer → 本脚本
 *
 * 游戏 JSON 在 Miraheze 的模块子页保存，rehead 的 link 指向原始内容：
 *   {{rehead|link=ink-game:/w/index.php?title=模块:作品名/main.json&action=raw}}
 *
 *   <div class="ink-mount" data-ink="auto" data-ink-storage="indexeddb"></div>
 *   作者省略 data-ink-storage 时使用 localStorage。
 *
 * 管线：<link rel="ink-game" href=...> → InkGameLoader → fetch → JSON
 *       → new inkjs.Story(json) → InkStory(adapter) → InkRenderer → DOM
 *
 * 安全设计：
 *   - Ink JSON 是不可信数据，仅交给 inkjs 解释(Ink 脚本语言，非 JavaScript)
 *   - 正文仅按白名单创建 br、hr、wbr、img、a；变量和选项只写文本
 *   - 错误消息用文本节点展示，不注入 HTML
 *   - 不 eval / new Function / document.write
 */
( function () {
	"use strict";

	function log() {
		mw.log.apply( mw, [ "[ink] " + arguments[ 0 ] ].concat( Array.prototype.slice.call( arguments, 1 ) ) );
	}

	// ---------- InkGameLoader ----------

	var Loader = {
		/**
		 * 发现页面内 link[rel="ink-game"] 并加载。
		 * @param {string} selectors 额外选择器(默认 'link[rel="ink-game"]')
		 * @return {Promise<Array>} 每个游戏 {name, story} 数组
		 */
		discover: function ( selectors ) {
			var links = document.querySelectorAll( selectors || 'link[rel="ink-game"]' );
			var games = [];
			Array.prototype.forEach.call( links, function ( el ) {
				var href = el.getAttribute( "href" ) || "";
				if ( href ) {
					games.push( { name: el.getAttribute( "data-name" ) || "", href: href, el: el } );
				}
			} );
			return games;
		},

		/**
		 * 加载一个游戏：fetch → 文本 → 剥离注释前缀 → JSON → Story
		 *
		 * 原生 Ink JSON 如模块:作品名/main.json?action=raw；仍接受旧的带 // 首行的文本文件。
		 *
		 * @param {string} href
		 * @return {Promise} 编译后的故事数据，可用于创建独立的读档实例。
		 */
		loadSource: function ( href ) {
			return fetch( href, { credentials: "same-origin" } )
				.then( function ( r ) {
					if ( !r.ok ) {
						throw new Error( "HTTP " + r.status + " " + r.statusText );
					}
					return r.text();
				} )
				.then( function ( text ) {
					// 剥离首行 // 注释（特殊:上传的 .txt 文件需要）
					var clean = String( text ).replace( /^\uFEFF/, "" ).replace( /^\/\/[^\n]*\n?/, "" );
					var json = null;
					try {
						json = JSON.parse( clean );
					} catch ( e ) {
						throw new Error( "JSON 解析失败: " + e.message );
					}
					return json;
				} );
		},
		loadStory: function ( href ) {
			return Loader.loadSource( href ).then( function ( json ) {
				return new inkjs.Story( json );
			} );
		}
	};

	// ---------- InkStory(adapter) ----------

	var InkStory = {
		canContinue: function ( story ) {
			return story && story.canContinue;
		},
		continueText: function ( story ) {
			return story.Continue();
		},
		choices: function ( story ) {
			return story ? story.currentChoices || [] : [];
		},
		choose: function ( story, index ) {
			story.ChooseChoiceIndex( index );
		},
		save: function ( story ) {
			if ( story && story.state && story.state.ToJson ) {
				return story.state.ToJson();
			}
			return null;
		},
		load: function ( story, json ) {
			if ( story && story.state && story.state.LoadJson ) {
				story.state.LoadJson( json );
				return true;
			}
			return false;
		}
	};

	function element( parent, tag, className, text ) {
		var node = document.createElement( tag );
		node.className = className;
		if ( text ) {
			node.textContent = text;
		}
		parent.appendChild( node );
		return node;
	}

	/* Lucide 0.468.0: bookmark, rotate-ccw, save, book-open (ISC).
	 * Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part
	 * of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
	 * Permission to use, copy, modify, and/or distribute this software for any
	 * purpose with or without fee is hereby granted, provided that the above
	 * copyright notice and this permission notice appear in all copies.
	 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
	 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
	 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
	 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
	 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
	 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
	 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
	 */
	var icons = {
		bookmark: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z",
		restart: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8 M3 3v5h5",
		save: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7 M7 3v4a1 1 0 0 0 1 1h7",
		load: "M12 7v14 M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"
	};

	function tool( parent, icon, label ) {
		var btn = element( parent, "button", "ink-" + icon );
		btn.type = "button";
		btn.title = label;
		btn.setAttribute( "aria-label", label );
		var ns = "http://www.w3.org/2000/svg";
		var svg = document.createElementNS( ns, "svg" );
		svg.setAttribute( "viewBox", "0 0 24 24" );
		svg.setAttribute( "aria-hidden", "true" );
		svg.setAttribute( "fill", "none" );
		svg.setAttribute( "stroke", "currentColor" );
		svg.setAttribute( "stroke-width", "2" );
		svg.setAttribute( "stroke-linecap", "round" );
		svg.setAttribute( "stroke-linejoin", "round" );
		var path = document.createElementNS( ns, "path" );
		path.setAttribute( "d", icons[ icon ] );
		svg.appendChild( path );
		btn.appendChild( svg );
		return btn;
	}

	// ---------- InkRenderer ----------

	var Renderer = {
		/**
		 * 在容器内构建游戏 DOM。
		 * @param {HTMLElement} container
		 * @return {Object} 阅读区和固定工具栏的节点
		 */
		build: function ( container ) {
			container.textContent = "";
			container.classList.add( "ink-game" );
			var page = element( container, "div", "ink-page" );
			var reader = element( page, "div", "ink-reader" );
			reader.tabIndex = 0;
			reader.setAttribute( "role", "region" );
			reader.setAttribute( "aria-label", "互动小说" );
			var slots = element( page, "div", "ink-slots" );
			slots.hidden = true;
			var track = element( container, "div", "ink-progress" );
			var controls = element( container, "div", "ink-controls" );
			var toggle = tool( controls, "bookmark", "存档与读档" );
			toggle.appendChild( document.createTextNode( "存档" ) );
			toggle.setAttribute( "aria-expanded", "false" );
			toggle.disabled = true;
			var status = element( controls, "span", "ink-status" );
			status.setAttribute( "role", "status" );
			var restart = tool( controls, "restart", "从头阅读" );
			restart.hidden = true;
			return {
				reader: reader, storyEl: element( reader, "div", "ink-story" ),
				choicesEl: element( reader, "div", "ink-choices" ),
				progress: element( track, "span", "" ), controlsEl: controls,
				slots: slots, toggle: toggle, status: status, restart: restart
			};
		},

		/**
		 * 安全追加一段文本(文本节点,绝不 innerHTML)。
		 */
		appendText: function ( el, text ) {
			if ( !text ) {
				return;
			}
			// Continue 通常带一个结尾换行，不额外生成空段。
			var lines = String( text ).replace( /\n$/, "" ).split( "\n" );
			lines.forEach( function ( line ) {
				element( el, "p", "", line );
			} );
		},

		/**
		 * 渲染选择按钮。
		 * @param {Array} choices inkjs 的 currentChoices
		 * @param {Function} onPick(index)
		 */
		renderChoices: function ( el, choices, onPick ) {
			el.textContent = "";
			choices.forEach( function ( c, i ) {
				var btn = document.createElement( "button" );
				btn.type = "button";
				btn.className = "ink-choice";
				btn.textContent = c.text; // 纯文本,不可执行
				btn.addEventListener( "click", function () {
					onPick( i );
				} );
				el.appendChild( btn );
			} );
		},

		/**
		 * 显示结束状态。
		 */
		renderEnd: function ( el ) {
			el.textContent = "";
			var end = document.createElement( "p" );
			end.className = "ink-end";
			end.textContent = "—— 故事结束 ——";
			el.appendChild( end );
		},

		/**
		 * 显示错误(文本方式)。
		 */
		renderError: function ( el, message ) {
			el.textContent = "";
			var err = document.createElement( "p" );
			err.className = "ink-error";
			err.textContent = "游戏加载失败: " + message;
			el.appendChild( err );
		}
	};

	// ---------- Miraheze：Inky 原生 JSON 中的受限行内 HTML ----------

	// 沿用旧名称和 v2 存档格式。旧围栏只用于识别需要重放的故事，不再解析。
	var JOURNAL = "cp:md:v1";
	// 仅识别完整的字面标签，属性值必须加引号。绝不把故事交给浏览器解析 HTML。
	var inlineTag = /<(br|hr|wbr|img|a|\/a)((?:[ \t]+[a-z][\w:.-]*[ \t]*=[ \t]*(?:"[^"<>\r\n]*"|'[^'<>\r\n]*'))*)[ \t]*(\/?)>/gi;

	function hasJournal( story ) {
		return typeof story.variablesState.$( JOURNAL ) === "string";
	}

	// 将种子和路径存入 ToJson；普通故事仍沿用 v1 纯文本存档。
	function prepareStory( json ) {
		var functions = new Set();
		var needsReplay = false;
		function scan( token ) {
			if ( Array.isArray( token ) ) {
				token.forEach( function ( part, i ) {
					if ( part === "^<<<md" && token[ i + 1 ] === "\n" ) {
						needsReplay = true;
					}
					scan( part );
				} );
			} else if ( typeof token === "string" ) {
				if ( !needsReplay && token.charAt( 0 ) === "^" && token.search( inlineTag ) !== -1 ) {
					needsReplay = true;
				}
			} else if ( token && typeof token === "object" ) {
				// Ink 函数和普通 knot 同属顶层命名容器，但调用函数不算进入场景。
				if ( typeof token[ "f()" ] === "string" ) {
					functions.add( token[ "f()" ] );
				}
				Object.keys( token ).forEach( function ( key ) { scan( token[ key ] ); } );
			}
		}
		var root = json.root;
		scan( root );
		if ( !Array.isArray( root ) || !needsReplay ) {
			return functions;
		}
		var named = root[ root.length - 1 ] || {};
		var decl = named[ "global decl" ] || [ "ev", "/ev", "end", null ];
		decl.splice( 1, 0, "str", "/str", { "VAR=": JOURNAL } );
		named[ "global decl" ] = decl;
		root[ root.length - 1 ] = named;
		return functions;
	}

	// Inky 默认只统计被剧情引用的节点。让引擎一起统计 knot 和 stitch，
	// 从而覆盖一轮内的连续跳转，并让 Ink 自己回滚换行预读产生的临时访问。
	function countScenes( story, functions ) {
		var paths = new Map();
		function register( container, prefix ) {
			var named = container.namedOnlyContent;
			if ( !named ) {
				return;
			}
			named.forEach( function ( child, name ) {
				if ( name === "global decl" || /^(c|g)-\d+$/.test( name ) || ( !prefix && functions.has( name ) ) ) {
					return;
				}
				var path = prefix + name;
				paths.set( path, child.visitsShouldBeCounted );
				child.visitsShouldBeCounted = true;
				if ( !prefix ) {
					register( child, name + "." );
				}
			} );
		}
		register( story.mainContentContainer, "" );
		return paths;
	}

	// 只保存已加载的场景。重读后的开篇已展示，但以此时的计数为新基线，
	// 不清空 Ink 自己用于条件判断的访问次数；读档时也不合并上一条分支。
	function sceneProgress( story, paths, saved ) {
		var loaded = Object.create( null );
		var pending = new Map();
		paths.forEach( function ( original, path ) {
			var count = story.state.VisitCountAtPathString( path );
			if ( saved ? saved[ path ] === true : count > 0 ) {
				loaded[ path ] = true;
			} else {
				pending.set( path, count );
			}
		} );
		return {
			loaded: loaded,
			advance: function () {
				pending.forEach( function ( before, path ) {
					if ( story.state.VisitCountAtPathString( path ) > before ) {
						loaded[ path ] = true;
						pending.delete( path );
					}
				} );
			}
		};
	}

	function resourceUrl( value, image ) {
		if ( !value || /[\x00-\x20\x7f\\]/.test( value ) || !/^(?:\/(?!\/)|https:\/\/|[?#])/i.test( value ) ) {
			return null;
		}
		try {
			var url = new URL( value, window.location.href );
			var local = url.origin === window.location.origin;
			if ( url.username || url.password || ( url.protocol !== "https:" && !( local && url.protocol === "http:" ) ) ) {
				return null;
			}
			if ( image && ( /^[?#]/.test( value ) || ( !local &&
				( url.origin !== "https://static.wikitide.net" || !url.pathname.startsWith( "/cubeprojectionwiki/" ) ) ) ) ) {
				return null;
			}
			return url;
		} catch ( e ) {
			return null;
		}
	}

	// 仅复制明确允许的属性。无效链接保留标签内文字，无效图片保留替代文字。
	function appendTag( parent, line, tag ) {
		var name = tag.name;
		if ( name === "br" || name === "hr" || name === "wbr" ) {
			element( parent, name, "" );
		} else if ( name === "/a" && tag.paired ) {
			return line;
		} else if ( name === "img" || tag.paired ) {
			var attrs = Object.create( null );
			tag.attrs.replace( /([\w:.-]+)[ \t]*=[ \t]*("[^"]*"|'[^']*')/g, function ( match, key, value ) {
				attrs[ key.toLowerCase() ] = value.slice( 1, -1 ).replace( /&amp;/g, "&" );
				return match;
			} );
			var image = name === "img";
			var url = resourceUrl( image ? attrs.src : attrs.href, image );
			if ( !url ) {
				if ( image && attrs.alt ) {
					parent.appendChild( document.createTextNode( attrs.alt ) );
				}
				return parent;
			}
			var node = element( parent, name, "" );
			if ( attrs.title ) {
				node.title = attrs.title;
			}
			if ( !image ) {
				node.href = url.href;
				if ( url.origin !== window.location.origin ) {
					node.target = "_blank";
					node.rel = "noopener noreferrer";
				}
				return node;
			}
			node.alt = attrs.alt || "";
			[ "width", "height" ].forEach( function ( key ) {
				if ( /^[1-9]\d{0,3}$/.test( attrs[ key ] ) ) {
					node[ key ] = Number( attrs[ key ] );
				}
			} );
			node.loading = "lazy";
			node.referrerPolicy = "no-referrer";
			node.src = url.href;
		} else {
			parent.appendChild( document.createTextNode( tag.raw ) );
		}
		return parent;
	}

	function appendLine( parent, story, output ) {
		var tags = [];
		var open = null;
		var marker = "\uFFFC";
		function collect( raw, name, attrs, slash ) {
			name = name.toLowerCase();
			var tag = { name: name, attrs: attrs, raw: raw };
			if ( name === "a" ) {
				open = slash ? null : tag;
			} else if ( name === "/a" && open && !attrs && !slash ) {
				tag.paired = open.paired = true;
				open = null;
			} else if ( name === "hr" ) {
				open = null;
			}
			tags.push( tag );
			return marker;
		}

		// inkjs 2.3.0：只有来自原文容器的字串才可产生标签。插值不参与分词，
		// 也不能拼接标签或属性。跳过 Ink 自己的 # 标签，沿用引擎的空白处理。
		if ( output.indexOf( "<" ) < 0 || output.indexOf( marker ) !== -1 ) {
			Renderer.appendText( parent, output );
			return;
		}
		var text = "";
		var inTag = false;
		story.state.outputStream.forEach( function ( item ) {
			if ( item.commandType === 24 || item.commandType === 25 ) {
				inTag = item.commandType === 24;
			} else if ( !inTag && typeof item.value === "string" ) {
				text += item.parent ? item.value.replace( inlineTag, collect ) : item.value;
			}
		} );
		if ( !tags.length ) {
			Renderer.appendText( parent, output );
			return;
		}
		var line = element( parent, "div", "ink-line" );
		var node = line;
		story.state.CleanOutputWhitespace( text ).replace( /\n$/, "" ).split( marker ).forEach( function ( part, i ) {
			if ( i > 0 ) {
				node = appendTag( node, line, tags[ i - 1 ] );
			}
			if ( part ) {
				node.appendChild( document.createTextNode( part ) );
			}
		} );
	}

	function appendTurn( parent, story ) {
		while ( story.canContinue ) {
			appendLine( parent, story, story.Continue() );
		}
	}

	// 以段落（末尾为选项区）和段内比例定位，换行宽度变化后仍可回到原处。
	function createViewport( dom, onMove ) {
		var reader = dom.reader;
		var paragraphs = dom.storyEl.children;
		var lastTop = 0;
		var anchor = null;

		function boundary( index ) {
			if ( index === 0 ) {
				return 0;
			}
			if ( index > paragraphs.length ) {
				return reader.scrollHeight;
			}
			return ( paragraphs[ index ] || dom.choicesEl ).offsetTop;
		}

		function position() {
			var top = reader.scrollTop;
			if ( top === lastTop && anchor ) {
				return anchor;
			}
			if ( top > 0 && top + reader.clientHeight >= reader.scrollHeight - 1 ) {
				return { index: -1, ratio: 0 };
			}
			var low = 0;
			var high = paragraphs.length + 1;
			while ( high - low > 1 ) {
				var mid = Math.floor( ( low + high ) / 2 );
				if ( boundary( mid ) <= top ) {
					low = mid;
				} else {
					high = mid;
				}
			}
			var start = boundary( low );
			return { index: low, ratio: Math.max( 0, top - start ) / Math.max( 1, boundary( high ) - start ) };
		}

		function paint( lookingBack ) {
			var max = reader.scrollHeight - reader.clientHeight;
			lastTop = reader.scrollTop;
			dom.progress.style.transform = "scaleX(" + ( max > 0 ? lastTop / max : 1 ) + ")";
			dom.restart.hidden = max > 0 && !lookingBack;
		}

		function jump( point ) {
			anchor = point;
			var start = boundary( point.index < 0 ? paragraphs.length + 1 : point.index );
			reader.scrollTop = start + point.ratio * ( boundary( point.index + 1 ) - start );
			paint( false );
		}

		reader.addEventListener( "scroll", function () {
			if ( !anchor || reader.scrollTop === lastTop ) {
				return;
			}
			anchor = position();
			paint( reader.scrollTop < lastTop );
			onMove();
		} );
		// 样式表与脚本并行加载。样式、字体或屏宽改变时，重新计算像素位置。
		if ( window.ResizeObserver ) {
			var observer = new ResizeObserver( function () {
				if ( anchor ) {
					jump( anchor );
				}
			} );
			observer.observe( reader );
			observer.observe( dom.storyEl );
			observer.observe( dom.choicesEl );
		}
		return { position: position, jump: jump };
	}

	function validPosition( point, count ) {
		return point && Number.isInteger( point.index ) && point.index >= -1 && point.index <= count &&
			typeof point.ratio === "number" && point.ratio >= 0 && point.ratio <= 1;
	}

	function parseSave( raw ) {
		var data = JSON.parse( raw );
		if ( !data || typeof data.state !== "string" || typeof data.savedAt !== "number" ||
			( data.version !== 1 && data.version !== 2 ) ||
			( data.loadedScenes !== undefined && ( !data.loadedScenes || typeof data.loadedScenes !== "object" ||
				Array.isArray( data.loadedScenes ) || Object.keys( data.loadedScenes ).some( function ( path ) {
					return data.loadedScenes[ path ] !== true;
				} ) ) ) ||
			( data.version === 1 && ( !Array.isArray( data.lines ) ||
				!data.lines.every( function ( line ) { return typeof line === "string"; } ) ) ) ||
			!validPosition( data.position, data.version === 1 ? data.lines.length : Number.MAX_SAFE_INTEGER ) ) {
			throw new Error( "存档格式不正确" );
		}
		return data;
	}

	// ---------- 阅读进度存储 ----------

	function createSaveStore( href, useDB ) {
		var url = new URL( href, document.baseURI ).href;
		var prefix = "ink-reader:" + url + ":";
		var db = window.cpDB;
		// 沿用旧版开关键，仅标记已提交的存档位置，不决定作者的目标存储。
		var marker = "ink-indexeddb:" + JSON.stringify( [ db && db.root, url ] );
		var slots = [ "1", "2", "3", "legacy" ];
		var progress = [ "auto", "position" ];
		var keys = progress.concat( slots );
		var store = { indexed: false };

		function localKey( key ) {
			return key === "legacy" ? "ink-save-" + href : prefix + key;
		}

		function storedInDB() {
			return localStorage.getItem( marker ) === "1";
		}

		function checkLocation() {
			if ( storedInDB() !== store.indexed ) {
				throw new Error( "存储方式已在其他页面更改，请刷新" );
			}
		}

		function readLocal( keys ) {
			var values = {};
			keys.forEach( function ( key ) {
				values[ key ] = localStorage.getItem( localKey( key ) );
			} );
			return values;
		}

		function readDB( keys ) {
			var values = {};
			return Promise.all( keys.map( function ( key ) {
				return db.get( prefix + key, null ).then( function ( raw ) {
					values[ key ] = raw;
				} );
			} ) ).then( function () { return values; } );
		}

		// 在渲染开篇或自动保存之前迁移原始快照和位置，保留两者的时间戳配对。
		store.open = function () {
			store.indexed = storedInDB();
			var migrate = store.indexed !== useDB;
			var wanted = migrate ? keys : progress;
			var source = store.indexed ? readDB( wanted ) : readLocal( wanted );
			if ( !migrate ) {
				return source;
			}
			return Promise.resolve( source ).then( function ( values ) {
				return Promise.resolve( values ).then( useDB ? moveToDB : moveToLocal ).catch( function ( e ) {
					// 目标不可写时沿用已读出的源；若其他页面已迁移，不能再用旧副本。
					checkLocation();
					log( "存档迁移失败，沿用原存储: ", e );
					return values;
				} );
			} );
		};
		store.slots = function () {
			checkLocation();
			return store.indexed ? readDB( slots ) : readLocal( slots );
		};
		store.write = function ( key, value, done, failed ) {
			try {
				checkLocation();
				var raw = JSON.stringify( value );
				if ( store.indexed ) {
					db.set( prefix + key, raw ).then( done, failed );
					return;
				}
				localStorage.setItem( localKey( key ), raw );
			} catch ( e ) {
				failed( e );
				return;
			}
			if ( done ) {
				done();
			}
		};

		function putLocal( key, value ) {
			if ( value === null ) {
				localStorage.removeItem( localKey( key ) );
			} else {
				localStorage.setItem( localKey( key ), value );
			}
		}

		function cleanupDB() {
			return Promise.all( keys.map( function ( key ) {
				return db.delete( prefix + key );
			} ) ).catch( function ( e ) { log( "旧副本未完全清理: ", e ); } );
		}

		function activateDB( values ) {
			checkLocation();
			localStorage.setItem( marker, "1" );
			store.indexed = true;
			return values;
		}

		function moveToDB( values ) {
			checkLocation();
			// 初次打开或仅清除了 localStorage：先查库，不用空数据覆盖已有存档。
			if ( keys.every( function ( key ) { return values[ key ] === null; } ) ) {
				return readDB( progress ).then( activateDB );
			}
			return Promise.all( keys.map( function ( key ) {
				return values[ key ] === null ? db.delete( prefix + key ) : db.set( prefix + key, values[ key ] );
			} ) ).then( function () {
				activateDB( values );
			} ).catch( function ( e ) {
				// cpDB 的各键是独立事务。清除中止操作留下的部分副本。
				checkLocation();
				return cleanupDB().then( function () { throw e; } );
			} ).then( function () {
				try {
					keys.forEach( function ( key ) { putLocal( key, null ); } );
				} catch ( e ) {
					log( "旧副本未完全清理: ", e );
				}
				return values;
			} );
		}

		function moveToLocal( values ) {
			checkLocation();
			var backup = readLocal( keys );
			var written = [];
			try {
				keys.forEach( function ( key ) {
					putLocal( key, values[ key ] );
					written.push( key );
				} );
				localStorage.removeItem( marker );
			} catch ( e ) {
				// 配额不足时逆序撤回已完成的写入；数据库仍是生效的存档。
				written.reverse().forEach( function ( key ) { putLocal( key, backup[ key ] ); } );
				throw e;
			}
			store.indexed = false;
			return cleanupDB().then( function () { return values; } );
		}

		return store;
	}

	// ---------- Player(整合) ----------

	function createPlayer( container, href ) {
		var dom = Renderer.build( container );
		var source, story, functions, scenes;
		var useDB = ( container.getAttribute( "data-ink-storage" ) || "" ).trim().toLowerCase() === "indexeddb";
		var store = createSaveStore( href, useDB );
		var busy = false;
		var temporary = false;
		var autoId = null;
		var timer;
		var viewport = createViewport( dom, function () {
			if ( !timer && autoId ) {
				timer = setTimeout( flushPosition, 150 );
			}
		} );

		function notice( text ) {
			dom.status.textContent = text;
		}

		function progressNotice( text ) {
			notice( store.indexed === useDB ? text : text + "（存储迁移失败，仍用原存储）" );
		}

		function snapshot() {
			try {
				var data = {
					version: hasJournal( story ) ? 2 : 1, savedAt: Math.max( Date.now(), autoId + 1 ),
					state: InkStory.save( story ), position: viewport.position(), loadedScenes: scenes.loaded
				};
				if ( data.version === 1 ) {
					data.lines = Array.prototype.map.call( dom.storyEl.children, function ( p ) { return p.textContent; } );
				}
				return data;
			} catch ( e ) {
				log( "生成存档失败: ", e );
				notice( "无法保存当前故事状态" );
				return null;
			}
		}

		function autoSave( message ) {
			if ( temporary ) {
				notice( "IndexedDB 读取失败，暂不保存，请刷新重试" );
				return;
			}
			clearTimeout( timer );
			timer = null;
			var data = snapshot();
			if ( !data ) {
				autoId = null;
				return;
			}
			autoId = data.savedAt;
			if ( store.indexed ) {
				notice( "正在保存进度…" );
			}
			store.write( "auto", data, function () {
				if ( autoId === data.savedAt ) {
					progressNotice( message || "进度已保存" );
				}
			}, function () {
				if ( autoId === data.savedAt ) {
					autoId = null;
					notice( "无法自动保存，请检查浏览器存储空间" );
				}
			} );
		}

		// 滚动时不序列化正文。只将位置应用到同一份自动快照。
		function flushPosition() {
			clearTimeout( timer );
			timer = null;
			if ( !autoId ) {
				return;
			}
			store.write( "position", { savedAt: autoId, position: viewport.position() }, null, function () {
				notice( "阅读位置未能保存" );
			} );
		}

		function resumePosition( data, raw ) {
			try {
				var saved = JSON.parse( raw );
				if ( saved && saved.savedAt === data.savedAt && validPosition( saved.position, data.version === 1 ? data.lines.length : Number.MAX_SAFE_INTEGER ) ) {
					return saved.position;
				}
			} catch ( e ) {
				log( "滚动位置不可用，改用分支存档的位置: ", e );
			}
			return data.position;
		}

		window.addEventListener( "pagehide", flushPosition );
		document.addEventListener( "visibilitychange", function () {
			if ( document.hidden ) {
				flushPosition();
			}
		} );

		function setBusy( pending ) {
			busy = pending;
			dom.toggle.disabled = dom.restart.disabled = dom.slots.inert = pending;
			dom.slots.setAttribute( "aria-busy", String( pending ) );
		}

		function renderSlots( values ) {
			setBusy( false );
			[ 1, 2, 3 ].forEach( function ( number ) { renderSlot( number, values ); } );
			dom.slots.querySelector( "button" ).focus( { preventScroll: true } );
		}

		function showSlots( open ) {
			dom.slots.hidden = !open;
			dom.reader.inert = open;
			dom.toggle.setAttribute( "aria-expanded", String( open ) );
			dom.slots.textContent = "";
			if ( !open ) {
				return;
			}
			function failed( e ) {
				log( "无法读取槽位: ", e );
				setBusy( false );
				showSlots( false );
				notice( "存档读取失败，请重试或刷新页面" );
			}
			if ( store.indexed ) {
				setBusy( true );
				Promise.resolve().then( store.slots ).then( renderSlots, failed );
			} else {
				try {
					renderSlots( store.slots() );
				} catch ( e ) {
					failed( e );
				}
			}
		}

		function display( point ) {
			showSlots( false );
			var choices = InkStory.choices( story );
			if ( choices.length ) {
				Renderer.renderChoices( dom.choicesEl, choices, pick );
			} else {
				Renderer.renderEnd( dom.choicesEl );
			}
			viewport.jump( point );
			dom.toggle.disabled = temporary;
		}

		function advance( openingPaths, restart ) {
			var first = dom.storyEl.children.length;
			appendTurn( dom.storyEl, story );
			if ( openingPaths ) {
				scenes = sceneProgress( story, openingPaths, restart ? {} : null );
			} else {
				scenes.advance();
			}
			display( { index: first, ratio: 0 } );
			autoSave();
		}

		function choose( target, index ) {
			InkStory.choose( target, index );
			if ( hasJournal( target ) ) {
				target.variablesState.$( JOURNAL, target.variablesState.$( JOURNAL ) + "," + index );
			}
		}

		function pick( index ) {
			try {
				choose( story, index );
				advance();
				dom.reader.focus( { preventScroll: true } );
			} catch ( e ) {
				log( "故事运行时错误: ", e );
				Renderer.renderError( dom.choicesEl, e.message );
			}
		}

		function start( initial ) {
			story = initial || new inkjs.Story( source );
			if ( hasJournal( story ) ) {
				story.variablesState.$( JOURNAL, String( story.state.storySeed ) );
			}
			dom.storyEl.textContent = "";
			advance( countScenes( story, functions ), !initial );
		}

		// ToJson 只有最后一次输出。用存档内的种子和路径在隔离实例重建历史，
		// 不在已加载的引擎上重复执行分支。当前节点和重建结果必须一致。
		function replay( next, fragment, paths, legacy ) {
			var path = next.variablesState.$( JOURNAL ).split( "," );
			var seed = path.shift();
			if ( !/^-?\d+$/.test( seed ) || !Number.isSafeInteger( Number( seed ) ) ) {
				throw new Error( "缺少 Ink 选择记录" );
			}
			var copy = new inkjs.Story( source );
			countScenes( copy, functions );
			copy.state.storySeed = Number( seed );
			copy.variablesState.$( JOURNAL, seed );
			appendTurn( fragment, copy );
			path.forEach( function ( index ) {
				if ( !/^\d+$/.test( index ) || Number( index ) >= copy.currentChoices.length ) {
					throw new Error( "选择记录与故事不符" );
				}
				choose( copy, Number( index ) );
				appendTurn( fragment, copy );
			} );
			// 读取 currentChoices 会为选项设置 index，比较前统一处理。
			if ( copy.currentChoices.length === next.currentChoices.length ) {
				var actual = InkStory.save( copy );
				var expected = InkStory.save( next );
				if ( actual === expected ) {
					return next;
				}
				// 旧 v2 档没有新增计数。只允许重放多出本版开启的访问项，
				// 其余引擎状态仍须完全一致。保留重放实例以补齐旧路径的计数。
				if ( legacy ) {
					var replayed = JSON.parse( actual );
					var saved = JSON.parse( expected );
					paths.forEach( function ( original, path ) {
						if ( !original && !Object.prototype.hasOwnProperty.call( saved.visitCounts, path ) ) {
							delete replayed.visitCounts[ path ];
						}
					} );
					if ( JSON.stringify( replayed ) === JSON.stringify( saved ) ) {
						return copy;
					}
				}
			}
			throw new Error( "重建结果与存档不符" );
		}

		// 先在另一个实例中读档，失败时不动当前的故事和正文。旧版仅保存了引擎状态。
		function restore( data ) {
			var next = new inkjs.Story( source );
			if ( !InkStory.load( next, data.state ) ) {
				throw new Error( "无法读取引擎状态" );
			}
			var fragment = document.createDocumentFragment();
			var paths = countScenes( next, functions );
			if ( hasJournal( next ) ) {
				next = replay( next, fragment, paths, !data.loadedScenes );
			} else if ( data.version === 2 ) {
				throw new Error( "当前故事不支持此存档" );
			} else {
				var lines = data.lines || [ next.currentText ];
				lines.forEach( function ( line ) { element( fragment, "p", "", line ); } );
				appendTurn( fragment, next );
			}
			if ( data.position && !validPosition( data.position, fragment.children.length ) ) {
				throw new Error( "阅读位置无效" );
			}
			scenes = sceneProgress( next, paths, data.loadedScenes );
			story = next;
			dom.storyEl.textContent = "";
			dom.storyEl.appendChild( fragment );
			display( data.position || { index: 0, ratio: 0 } );
		}

		function renderSlot( number, values ) {
			var raw = values[ number ];
			var old = number === 1 && values.legacy;
			function readSlot() {
				return raw !== null ? parseSave( raw ) : old ? { state: old } : null;
			}
			var row = element( dom.slots, "div", "ink-slot" );
			var info = element( row, "div", "ink-slot-info" );
			var name = "存档 " + number;
			var title = element( info, "span", "", name );
			var save = tool( row, "save", "保存到" + name );
			var load = tool( row, "load", "读取" + name );
			try {
				var data = readSlot();
				load.disabled = !data;
				if ( data && data.version ) {
					if ( data.version === 1 ) {
						var line = data.lines[ data.position.index ] || data.lines[ data.lines.length - 1 ];
						title.textContent += line ? " · " + line : "";
					}
					element( info, "small", "", new Date( data.savedAt ).toLocaleString() );
				} else {
					title.textContent += data ? " · 旧版" : " · 空";
				}
			} catch ( e ) {
				title.textContent += " · 无法读取";
			}
			save.addEventListener( "click", function () {
				if ( ( raw !== null || old ) && !window.confirm( "覆盖" + name + "？" ) ) {
					return;
				}
				var current = snapshot();
				if ( !current ) {
					return;
				}
				setBusy( true );
				store.write( number, current, function () {
					setBusy( false );
					showSlots( false );
					dom.toggle.focus( { preventScroll: true } );
					notice( "已保存到" + name );
				}, function () {
					setBusy( false );
					notice( "保存失败，请检查浏览器存储空间" );
				} );
			} );
			load.addEventListener( "click", function () {
				try {
					restore( readSlot() );
					autoSave( "已读取" + name );
					dom.reader.focus( { preventScroll: true } );
				} catch ( e ) {
					notice( name + " 读取失败，当前进度未变" );
				}
			} );
		}

		dom.toggle.addEventListener( "click", function () { showSlots( dom.slots.hidden ); } );
		container.addEventListener( "keydown", function ( event ) {
			if ( event.key === "Escape" && !busy && !dom.slots.hidden ) {
				showSlots( false );
				dom.toggle.focus();
			}
		} );
		dom.restart.addEventListener( "click", function () {
			if ( window.confirm( "从头阅读？自动进度将重置，手动存档会保留。" ) ) {
				start();
				dom.reader.focus( { preventScroll: true } );
			}
		} );

		Renderer.appendText( dom.storyEl, "正在加载游戏…" );
		Loader.loadSource( href )
			.then( function ( json ) {
				functions = prepareStory( json );
				source = json;
				var initial = new inkjs.Story( source );
				return Promise.resolve().then( store.open ).then( function ( values ) {
					if ( values.auto !== null ) {
						try {
							var data = parseSave( values.auto );
							data.position = resumePosition( data, values.position );
							restore( data );
							autoId = data.savedAt;
							progressNotice( "已恢复上次进度" );
							return;
						} catch ( e ) {
							log( "无法恢复上次进度: ", e );
						}
					}
					start( initial );
				}, function ( e ) {
					// 读取失败不等于空库；不要用开篇覆盖未读到的 IndexedDB 进度。
					log( "无法读取存储: ", e );
					temporary = store.indexed;
					start( initial );
				} );
			} )
			.catch( function ( err ) {
				log( "加载失败: ", err );
				Renderer.renderError( dom.storyEl, err && err.message ? err.message : String( err ) );
			} );

		return {
			container: container,
			state: function () {
				return InkStory.save( story );
			},
			restore: function ( json ) {
				if ( !story || busy ) {
					return false;
				}
				try {
					restore( { state: json } );
					autoSave();
					return true;
				} catch ( e ) {
					return false;
				}
			}
		};
	}

	// ---------- 入口 ----------

	// Common.js 并行加载脚本，等待 inkjs 运行时就绪。
	function waitFor( name, timeoutMs ) {
		return new Promise( function ( resolve ) {
			if ( window[ name ] ) {
				resolve();
				return;
			}
			var tries = 0;
			var timer = setInterval( function () {
				tries++;
				if ( window[ name ] ) {
					clearInterval( timer );
					resolve();
				} else if ( tries * 100 > ( timeoutMs || 8000 ) ) {
					clearInterval( timer );
					resolve(); // 超时也 resolve，由 init 报错
				}
			}, 100 );
		} );
	}

	function init() {
		waitFor( "inkjs", 8000 ).then( function () {
			if ( !window.inkjs ) {
				mw.log.error( "[ink] inkjs 未加载（8s 超时）" );
				return;
			}
			var games = Loader.discover();
			if ( !games.length ) {
				return;
			}
			games.forEach( function ( g ) {
				// 挂载点：页面中显式声明 <div class="ink-mount" data-ink="href或index">
				// 匹配规则：data-ink 等于完整 href，或与 link 顺序对应（未声明时用第一个）
				var mounts = document.querySelectorAll( '.ink-mount[data-ink]' );
				var mount = null;
				Array.prototype.forEach.call( mounts, function ( m ) {
					if ( !mount && ( m.getAttribute( "data-ink" ) === g.href ||
						m.getAttribute( "data-ink" ) === "auto" ) ) {
						mount = m;
					}
				} );
				if ( !mount ) {
					mount = document.querySelector( '.ink-mount' );
				}
				if ( !mount ) {
					mw.log.warn( "[ink] 未找到挂载点，link href=" + g.href );
					return;
				}
				createPlayer( mount, g.href );
			} );
		} );
	}

	if ( document.readyState === "loading" ) {
		document.addEventListener( "DOMContentLoaded", init );
	} else {
		init();
	}

	// 暴露 API(供页面脚本/调试使用,均为文本安全接口)
	window.CPIink = {
		Loader: Loader,
		InkStory: InkStory,
		Renderer: Renderer,
		createPlayer: createPlayer
	};
} )();
