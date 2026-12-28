/*global mw, inkjs*/
/**
 * MediaWiki:Ink.js — Ink 文字冒险游戏 Player(平台可信 Runtime)
 *
 * 由 {{libs|js=inkplayer}} 加载（自动依赖 ink、markdownit 与 MediaWiki:Ink.css）：
 *   - ink     → inkjs 2.3.0(CDN,UMD,挂到 window.inkjs)
 *   - inkplayer → 本脚本
 *
 * 游戏 JSON 在 Miraheze 的模块子页保存，rehead 的 link 指向原始内容：
 *   {{rehead|link=ink-game:/w/index.php?title=模块:作品名/main.json&action=raw}}
 *
 * 管线：<link rel="ink-game" href=...> → InkGameLoader → fetch → JSON
 *       → new inkjs.Story(json) → InkStory(adapter) → InkRenderer → DOM
 *
 * 安全设计：
 *   - Ink JSON 是不可信数据，仅交给 inkjs 解释(Ink 脚本语言，非 JavaScript)
 *   - 仅 <<<md 围栏内的输出经 markdown-it 分词，固定标签白名单建 DOM；变量和正文只写文本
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

	// ---------- Miraheze：直接读取 Inky 导出的 JSON ----------

	var JOURNAL = "cp:md:v1"; // 冒号不是 Ink 标识符，避免占用作者变量。
	var markdown;

	function hasJournal( story ) {
		return typeof story.variablesState.$( JOURNAL ) === "string";
	}

	// 只对含独立围栏的故事，在内存中的 global decl 加一个空字符串。
	// 这样 ToJson 能保存种子和路径，不必另存历史文字，也不用作者声明变量。
	function prepareMarkdown( json ) {
		function containsFence( token ) {
			if ( Array.isArray( token ) ) {
				return token.some( function ( part, i ) {
					return ( part === "^<<<md" && token[ i + 1 ] === "\n" ) || containsFence( part );
				} );
			}
			return token && typeof token === "object" && Object.keys( token ).some( function ( key ) {
				return containsFence( token[ key ] );
			} );
		}
		var root = json.root;
		if ( !Array.isArray( root ) || !containsFence( root ) ) {
			return;
		}
		var named = root[ root.length - 1 ] || {};
		var decl = named[ "global decl" ] || [ "ev", "/ev", "end", null ];
		decl.splice( 1, 0, "str", "/str", { "VAR=": JOURNAL } );
		named[ "global decl" ] = decl;
		root[ root.length - 1 ] = named;
	}

	// inkjs 2.3.0：Continue 的文本已丢失标题、缩进和插值边界。
	// 取同一次输出流：原文字串属于容器，EvalOutput 新建的值没有 parent。
	// 标签（BeginTag=24、EndTag=25）会附到下一行，可能正好是闭围栏。
	function markdownLine( story, block ) {
		var line = "";
		var hashes = "";
		var tag = null;
		function placeholder( value ) {
			return "\uE000" + ( block.values.push( value ) - 1 ) + "\uE001";
		}
		story.state.outputStream.forEach( function ( item ) {
			if ( item.commandType === 24 ) {
				hashes += "#";
				tag = "";
			} else if ( item.commandType === 25 ) {
				if ( tag ) {
					block.lines.push( hashes + " " + tag );
					hashes = "";
				}
				tag = null;
			} else if ( typeof item.value === "string" && !item.isNewline ) {
				var part = item.parent ? item.value.replace( /\uE000/g, placeholder ) : placeholder( item.value );
				if ( tag === null ) {
					line += part;
				} else {
					tag += part;
				}
			}
		} );
		// 行首的 - 会被 Ink 编译为匿名聚集点 g-N。只把进入它的第一行视为列表项。
		var container = story.state.previousPointer.container;
		if ( container && container !== block.container && /^g-\d+$/.test( container.name ) &&
			line !== ">>>" && line !== "<<<md" ) {
			line = "- " + line;
		}
		block.container = container;
		return line;
	}

	// Markdown 分词时看不到变量值；分词后才以文本填入，不能构造语法或围栏。
	function markdownBlock( block, plain ) {
		var values = block.values;
		function text( content ) {
			return content.replace( /\uE000(\d+)\uE001/g, function ( marker, index ) {
				return index < values.length ? values[ index ] : marker;
			} );
		}
		var source = block.lines.join( "\n" );
		var root = document.createElement( "div" );
		root.className = "ink-md";
		if ( plain || !window.markdownit ) {
			if ( !plain ) {
				log( "markdown-it 未加载，按纯文本显示" );
			}
			element( root, "pre", "", text( source ) );
			return root;
		}
		if ( !markdown ) {
			markdown = window.markdownit( { html: false, linkify: false } )
				.disable( [ "link", "image", "autolink", "reference", "entity", "strikethrough" ] );
		}
		// 不使用 render()，不接受故事提供的 HTML、属性、链接或图片。
		function append( parent, tokens ) {
			var node = parent;
			tokens.forEach( function ( token ) {
				if ( token.hidden ) {
					return;
				}
				if ( token.type === "inline" ) {
					append( node, token.children );
				} else if ( token.type === "fence" || token.type === "code_block" ) {
					element( element( node, "pre", "" ), "code", "", text( token.content ) );
				} else if ( token.type === "code_inline" ) {
					element( node, "code", "", text( token.content ) );
				} else if ( token.type === "softbreak" || token.type === "hardbreak" || token.type === "hr" ) {
					element( node, token.type === "hr" ? "hr" : "br", "" );
				} else if ( /^(p|h[1-6]|strong|em|ul|ol|li|blockquote|table|thead|tbody|tr|th|td)$/.test( token.tag ) ) {
					node = token.nesting === 1 ? element( node, token.tag, "" ) : node.parentNode;
				} else if ( token.content ) {
					node.appendChild( document.createTextNode( text( token.content ) ) );
				}
			} );
		}
		append( root, markdown.parse( source, {} ) );
		return root;
	}

	function appendTurn( parent, story ) {
		var enabled = hasJournal( story );
		var block = null;
		function finish( reason ) {
			if ( reason ) {
				log( "Markdown 块异常，按普通文本显示：", reason );
			}
			parent.appendChild( markdownBlock( block, !!reason ) );
			block = null;
		}
		while ( story.canContinue ) {
			var output = story.Continue();
			if ( !block ) {
				// 只有源码中的独立字面行能开块，变量输出同名文本无效。
				if ( enabled && output.trim() === "<<<md" && story.state.outputStream.some( function ( item ) {
					return item.parent && item.value === "<<<md";
				} ) ) {
					block = { lines: [], values: [], container: story.state.previousPointer.container };
				} else {
					Renderer.appendText( parent, output );
				}
				continue;
			}
			var line = markdownLine( story, block );
			if ( line === ">>>" ) {
				finish();
			} else if ( line === "<<<md" ) {
				finish( "起始标记重复" );
				block = { lines: [], values: [], container: story.state.previousPointer.container };
			} else {
				// 可选的 │ 占住空行或保护代码缩进，避免 Inky 在导出时删掉。
				block.lines.push( line.replace( /^│/, "" ) );
			}
		}
		if ( block ) {
			finish( "缺少结束标记 >>>" );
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
			( data.version === 1 && ( !Array.isArray( data.lines ) ||
				!data.lines.every( function ( line ) { return typeof line === "string"; } ) ) ) ||
			!validPosition( data.position, data.version === 1 ? data.lines.length : Number.MAX_SAFE_INTEGER ) ) {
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
			var data = {
				version: hasJournal( story ) ? 2 : 1, savedAt: Date.now(),
				state: InkStory.save( story ), position: viewport.position()
			};
			if ( data.version === 1 ) {
				data.lines = Array.prototype.map.call( dom.storyEl.children, function ( p ) { return p.textContent; } );
			}
			return data;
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
			appendTurn( dom.storyEl, story );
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
			advance();
		}

		// ToJson 只有最后一次输出。用存档内的种子和路径在隔离实例重建历史，
		// 不在已加载的引擎上重复执行分支。当前节点和重建结果必须一致。
		function replay( next, fragment ) {
			var path = next.variablesState.$( JOURNAL ).split( "," );
			var seed = path.shift();
			if ( !/^-?\d+$/.test( seed ) || !Number.isSafeInteger( Number( seed ) ) ) {
				throw new Error( "缺少 Ink 选择记录" );
			}
			var copy = new inkjs.Story( source );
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
			if ( copy.currentChoices.length !== next.currentChoices.length || InkStory.save( copy ) !== InkStory.save( next ) ) {
				throw new Error( "重建结果与存档不符" );
			}
		}

		// 先在另一个实例中读档，失败时不动当前的故事和正文。旧版仅保存了引擎状态。
		function restore( data ) {
			var next = new inkjs.Story( source );
			if ( !InkStory.load( next, data.state ) ) {
				throw new Error( "无法读取引擎状态" );
			}
			var fragment = document.createDocumentFragment();
			if ( hasJournal( next ) ) {
				replay( next, fragment );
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
				prepareMarkdown( json );
				source = json;
				var initial = new inkjs.Story( source );
				return hasJournal( initial ) ? waitFor( "markdownit", 8000 ).then( function () { return initial; } ) : initial;
			} )
			.then( function ( initial ) {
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
				start( initial );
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

	// Common.js 并行加载依赖。没有 Markdown 的故事不等待分词器。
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
