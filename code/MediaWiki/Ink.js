/*global mw, inkjs*/
/**
 * MediaWiki:Ink.js — Ink 文字冒险游戏 Player(平台可信 Runtime)
 *
 * 由 {{libs|js=inkplayer}} 加载（自动依赖 ink 与 MediaWiki:Ink.css）：
 *   - ink     → inkjs 2.3.0(CDN,UMD,挂到 window.inkjs)
 *   - inkplayer → 本脚本
 *
 * 游戏 JSON 通过 rehead 的 link 参数声明(白名单校验)：
 *   {{rehead|link=ink-game:https://cdn.jsdelivr.net/.../story.json}}
 * 或站内文件：link=ink-game:/wiki/File:story.json
 *
 * 管线：<link rel="ink-game" href=...> → InkGameLoader → fetch → JSON
 *       → new inkjs.Story(json) → InkStory(adapter) → InkRenderer → DOM
 *
 * 安全设计：
 *   - Ink JSON 是不可信数据，仅交给 inkjs 解释(Ink 脚本语言，非 JavaScript)
 *   - 文本/选择/标签一律用 textContent 写入 DOM,绝不 innerHTML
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
		 * 兼容两种上传方式：
		 *   - API 创建：File:xxx.json（contentmodel=json，无前缀）
		 *   - 特殊:上传：File:xxx.json.txt（MIME 校验要求内容为纯文本，
		 *     用户需在 JSON 前加一行 // 注释，如：
		 *       // Ink story (JSON follows)
		 *       {"inkVersion":21,...}
		 *     本函数自动剥离首行 // 注释后再解析）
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
					var clean = String( text ).replace( /^\/\/[^\n]*\n?/, "" );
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
			if ( story && story.state && story.state.toJson ) {
				return story.state.toJson();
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
		if ( !data || data.version !== 1 || typeof data.state !== "string" ||
			!Array.isArray( data.lines ) || !data.lines.every( function ( line ) { return typeof line === "string"; } ) ||
			!validPosition( data.position, data.lines.length ) || typeof data.savedAt !== "number" ) {
			throw new Error( "存档格式不正确" );
		}
		return data;
	}

	// ---------- Player(整合) ----------

	function createPlayer( container, href ) {
		var dom = Renderer.build( container );
		var source, story;
		var prefix = "ink-reader:" + new URL( href, document.baseURI ).href + ":";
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

		function snapshot() {
			return {
				version: 1, savedAt: Date.now(), state: InkStory.save( story ),
				position: viewport.position(),
				lines: Array.prototype.map.call( dom.storyEl.children, function ( p ) { return p.textContent; } )
			};
		}

		function autoSave( message ) {
			clearTimeout( timer );
			timer = null;
			autoId = null;
			try {
				var data = snapshot();
				localStorage.setItem( prefix + "auto", JSON.stringify( data ) );
				autoId = data.savedAt;
				notice( message || "进度已保存" );
			} catch ( e ) {
				notice( "无法自动保存，请检查浏览器存储空间" );
			}
		}

		// 滚动时不序列化正文。只将位置应用到同一份自动快照。
		function flushPosition() {
			clearTimeout( timer );
			timer = null;
			if ( !autoId ) {
				return;
			}
			try {
				localStorage.setItem( prefix + "position", JSON.stringify( {
					savedAt: autoId, position: viewport.position()
				} ) );
			} catch ( e ) {
				notice( "阅读位置未能保存" );
			}
		}

		function resumePosition( data ) {
			try {
				var saved = JSON.parse( localStorage.getItem( prefix + "position" ) );
				if ( saved && saved.savedAt === data.savedAt && validPosition( saved.position, data.lines.length ) ) {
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

		function showSlots( open ) {
			dom.slots.hidden = !open;
			dom.reader.inert = open;
			dom.toggle.setAttribute( "aria-expanded", String( open ) );
			if ( open ) {
				dom.slots.textContent = "";
				[ 1, 2, 3 ].forEach( renderSlot );
				dom.slots.querySelector( "button" ).focus( { preventScroll: true } );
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
			dom.toggle.disabled = false;
		}

		function advance() {
			var first = dom.storyEl.children.length;
			while ( story.canContinue ) {
				Renderer.appendText( dom.storyEl, story.Continue() );
			}
			display( { index: first, ratio: 0 } );
			autoSave();
		}

		function pick( index ) {
			try {
				InkStory.choose( story, index );
				advance();
				dom.reader.focus( { preventScroll: true } );
			} catch ( e ) {
				log( "故事运行时错误: ", e );
				Renderer.renderError( dom.choicesEl, e.message );
			}
		}

		function start() {
			story = new inkjs.Story( source );
			dom.storyEl.textContent = "";
			advance();
		}

		// 先在另一个实例中读档，失败时不动当前的故事和正文。旧版仅保存了引擎状态。
		function restore( data ) {
			var next = new inkjs.Story( source );
			if ( !InkStory.load( next, data.state ) ) {
				throw new Error( "无法读取引擎状态" );
			}
			var lines = data.lines || [ next.currentText ];
			var fragment = document.createDocumentFragment();
			lines.forEach( function ( line ) { element( fragment, "p", "", line ); } );
			while ( next.canContinue ) {
				Renderer.appendText( fragment, next.Continue() );
			}
			story = next;
			dom.storyEl.textContent = "";
			dom.storyEl.appendChild( fragment );
			display( data.position || { index: 0, ratio: 0 } );
		}

		function readSlot( number ) {
			var raw = localStorage.getItem( prefix + number );
			if ( raw !== null ) {
				return parseSave( raw );
			}
			var old = number === 1 && localStorage.getItem( "ink-save-" + href );
			return old ? { state: old } : null;
		}

		function renderSlot( number ) {
			var row = element( dom.slots, "div", "ink-slot" );
			var info = element( row, "div", "ink-slot-info" );
			var name = "存档 " + number;
			var title = element( info, "span", "", name );
			var save = tool( row, "save", "保存到" + name );
			var load = tool( row, "load", "读取" + name );
			try {
				var data = readSlot( number );
				load.disabled = !data;
				if ( data && data.lines ) {
					var line = data.lines[ data.position.index ] || data.lines[ data.lines.length - 1 ];
					title.textContent += line ? " · " + line : "";
					element( info, "small", "", new Date( data.savedAt ).toLocaleString() );
				} else {
					title.textContent += data ? " · 旧版" : " · 空";
				}
			} catch ( e ) {
				title.textContent += " · 无法读取";
			}
			save.addEventListener( "click", function () {
				try {
					var exists = localStorage.getItem( prefix + number ) !== null ||
						( number === 1 && localStorage.getItem( "ink-save-" + href ) !== null );
					if ( exists && !window.confirm( "覆盖" + name + "？" ) ) {
						return;
					}
					localStorage.setItem( prefix + number, JSON.stringify( snapshot() ) );
					showSlots( false );
					dom.toggle.focus( { preventScroll: true } );
					notice( "已保存到" + name );
				} catch ( e ) {
					notice( "保存失败，请检查浏览器存储空间" );
				}
			} );
			load.addEventListener( "click", function () {
				try {
					restore( readSlot( number ) );
					autoSave( "已读取" + name );
					dom.reader.focus( { preventScroll: true } );
				} catch ( e ) {
					notice( name + " 读取失败，当前进度未变" );
				}
			} );
		}

		dom.toggle.addEventListener( "click", function () { showSlots( dom.slots.hidden ); } );
		container.addEventListener( "keydown", function ( event ) {
			if ( event.key === "Escape" && !dom.slots.hidden ) {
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
				source = json;
				try {
					var raw = localStorage.getItem( prefix + "auto" );
					if ( raw !== null ) {
						var data = parseSave( raw );
						data.position = resumePosition( data );
						restore( data );
						autoId = data.savedAt;
						notice( "已恢复上次进度" );
						return;
					}
				} catch ( e ) {
					log( "无法恢复上次进度: ", e );
				}
				start();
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
				if ( !story ) {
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

	// 等待 inkjs 就绪(getScript 返回后全局可用)
	function waitInkjs( timeoutMs ) {
		return new Promise( function ( resolve ) {
			if ( window.inkjs ) {
				resolve();
				return;
			}
			var tries = 0;
			var timer = setInterval( function () {
				tries++;
				if ( window.inkjs ) {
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
		waitInkjs( 8000 ).then( function () {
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
