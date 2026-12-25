/*global mw*/
/** MediaWiki:Forum.js — 增强 DPLforum 和 InputBox，发帖、回帖仍由站点处理。 */
( function () {
	"use strict";

	var root = document.getElementById( "cp-forum" );
	if ( !root || root.dataset.ready ) {
		return;
	}
	root.dataset.ready = "true";

	function element( tag, text ) {
		var node = document.createElement( tag );
		node.textContent = text || "";
		return node;
	}

	function enhanceComposer( form ) {
		var field = form.elements.title;
		var status = element( "div" );
		status.className = "fp-message";
		status.setAttribute( "role", "status" );
		form.after( status );
		field.setAttribute( "aria-label", "新话题标题" );
		field.addEventListener( "input", function () {
			status.textContent = "";
		} );
		var checking = false;
		var approved = false;
		form.addEventListener( "submit", async function ( event ) {
			if ( approved ) {
				return;
			}
			event.preventDefault();
			if ( checking ) {
				return;
			}
			var original = field.value;
			var name = original.trim().replace( /^(?:论坛|論壇|Forum)\s*:\s*/i, "" ).trim();
			if ( !name || name.includes( "#" ) ) {
				status.textContent = "请输入有效的话题标题，不要包含 #。";
				return;
			}
			checking = true;
			status.textContent = "正在检查标题…";
			try {
				await mw.loader.using( [ "mediawiki.api", "mediawiki.Title", "mediawiki.util" ] );
				if ( field.value !== original ) {
					return;
				}
				var title = mw.Title.newFromText( form.elements.prefix.value + name );
				if ( !title || title.getNamespaceId() !== 110 ) {
					status.textContent = "标题无效，请换一个标题。";
					return;
				}
				var result = await new mw.Api().get( {
					action: "query", formatversion: 2, titles: title.getPrefixedText(),
					prop: "info|templates", tltemplates: "模板:论坛版块",
					intestactions: "create|edit", intestactionsdetail: "boolean"
				} );
				if ( field.value !== original ) {
					return;
				}
				var page = result.query.pages[ 0 ];
				if ( page.invalid || page.ns !== 110 ) {
					status.textContent = "标题无效，请换一个标题。";
				} else if ( !page.missing ) {
					var isEntrance = page.templates && page.templates.length;
					var link = element( "a", isEntrance ? "前往论坛入口 →" : "查看已有话题 →" );
					link.href = mw.util.getUrl( page.title );
					status.textContent = isEntrance ? "这是论坛入口的名称，请换一个标题。" : "这个标题已有人使用。";
					status.appendChild( link );
				} else if ( page.actions.create !== true || page.actions.edit !== true ) {
					status.textContent = "当前账户无权创建此话题。";
				} else {
					// 原样保留 InputBox 的 action、prefix、preload 与提交按钮。
					status.textContent = "";
					field.value = title.getMainText();
					approved = true;
					form.requestSubmit( event.submitter || form.elements.create );
				}
			} catch ( err ) {
				if ( field.value === original ) {
					status.textContent = "暂时无法检查标题，请稍后重试。";
				}
			} finally {
				checking = approved = false;
			}
		} );
	}

	// 评论不产生页面修订。只展开一次计数，避免按话题逐个请求。
	async function loadCounts( rows ) {
		var expressions = rows.map( function ( row ) {
			var name = row.querySelector( ".forum_title a" ).textContent.trim();
			// 只允许普通页面标题进入解析器，绝不展开模板或 HTML。
			if ( !name || /[{}|<>\[\]#\r\n]/.test( name ) ) {
				throw new Error( "无效的话题标题" );
			}
			return "{{NUMBEROFCOMMENTSPAGE:论坛:" + name + "}}";
		} );
		await mw.loader.using( "mediawiki.api" );
		var data = await new mw.Api().post( {
			action: "expandtemplates", prop: "wikitext", text: expressions.join( "|" )
		} );
		var counts = data.expandtemplates.wikitext.split( "|" );
		if ( counts.length !== rows.length || counts.some( function ( n ) { return !/^\d+$/.test( n ); } ) ) {
			throw new Error( "无效的评论计数" );
		}
		return counts;
	}

	function enhanceList( rows ) {
		var tools = root.querySelector( "#fp-tools" );
		var search = element( "input" );
		search.type = "search";
		search.placeholder = "搜索本页标题或发起人";
		search.setAttribute( "aria-label", search.placeholder );
		var unanswered = element( "button", "未回复" );
		unanswered.type = "button";
		unanswered.hidden = true;
		unanswered.setAttribute( "aria-pressed", "false" );
		var empty = element( "div", "本页没有匹配的话题。" );
		empty.className = "fp-no-match";
		empty.setAttribute( "role", "status" );
		empty.hidden = true;
		var reset = element( "button", "清空筛选" );
		reset.type = "button";
		empty.appendChild( reset );
		tools.append( search, unanswered );
		tools.after( empty );

		function filter() {
			var key = search.value.trim().toLowerCase();
			var onlyNew = unanswered.getAttribute( "aria-pressed" ) === "true";
			rows.forEach( function ( row ) {
				var text = row.querySelector( ".forum_title" ).textContent + " " + row.querySelector( ".forum_author" ).textContent;
				row.hidden = !text.toLowerCase().includes( key ) || ( onlyNew && row.dataset.replies !== "0" );
			} );
			empty.hidden = rows.some( function ( row ) { return !row.hidden; } );
		}
		search.addEventListener( "input", filter );
		unanswered.addEventListener( "click", function () {
			unanswered.setAttribute( "aria-pressed", unanswered.getAttribute( "aria-pressed" ) !== "true" );
			filter();
		} );
		reset.addEventListener( "click", function () {
			search.value = "";
			unanswered.setAttribute( "aria-pressed", "false" );
			filter();
			search.focus();
		} );
		loadCounts( rows ).then( function ( counts ) {
			rows.forEach( function ( row, index ) {
				row.dataset.replies = counts[ index ];
				var badge = element( "td", counts[ index ] + " 回复" );
				badge.className = "fp-count";
				row.appendChild( badge );
			} );
			unanswered.hidden = false;
		} ).catch( function () {
			// 不显示未知计数，不阻塞查询和阅读。
		} );
	}

	var form = root.querySelector( "#fp-compose form.createbox" );
	if ( form ) {
		enhanceComposer( form );
	}
	// CSS 用第 21 行判断是否显示下一页，筛选和计数只取前 20 行。
	var rows = Array.from( root.querySelectorAll( ".fp-threads tr" ) ).slice( 0, 20 );
	if ( rows.length ) {
		enhanceList( rows );
	} else if ( root.querySelector( ".fp-pages span:first-child a" ) ) {
		root.querySelector( ".fp-empty" ).textContent = "本页暂无话题，请返回上一页。";
	}
} )();
