"use strict";
(self["webpackChunkwebsite"] = self["webpackChunkwebsite"] || []).push([["comments"],{

/***/ "./ts/comments.tsx"
/*!*************************!*\
  !*** ./ts/comments.tsx ***!
  \*************************/
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   run: () => (/* binding */ run)
/* harmony export */ });
/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! react */ "./node_modules/react/index.js");
/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(react__WEBPACK_IMPORTED_MODULE_0__);
/* harmony import */ var react_dom_client__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! react-dom/client */ "./node_modules/react-dom/client.js");
/* harmony import */ var marked__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! marked */ "./node_modules/marked/lib/marked.esm.js");
/* harmony import */ var marked_smartypants__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! marked-smartypants */ "./node_modules/marked-smartypants/lib/index.mjs");
/* harmony import */ var dompurify__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(/*! dompurify */ "./node_modules/dompurify/dist/purify.es.mjs");
/* harmony import */ var katex__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__(/*! katex */ "./node_modules/katex/dist/katex.mjs");
/* harmony import */ var zustand__WEBPACK_IMPORTED_MODULE_6__ = __webpack_require__(/*! zustand */ "./node_modules/zustand/esm/index.mjs");







function katexify(text) {
    const katexOpts = {
        macros: [],
        throwOnError: false,
    };
    return text
        .replaceAll(/\$\$[^\$]*\$\$/g, (substr) => katex__WEBPACK_IMPORTED_MODULE_5__.renderToString(substr.slice(2, -2), {
        ...katexOpts,
        displayMode: true,
    }))
        .replaceAll(/\$[^\$]*\$/g, (substr) => katex__WEBPACK_IMPORTED_MODULE_5__.renderToString(substr.slice(1, -1), {
        ...katexOpts,
        displayMode: false,
    }));
}
function impossible(_) {
    throw "Impossible";
}
function parsePost() {
    const url = new URL(document.URL);
    const match = url.pathname.match(/^\/posts\/([a-zA-Z0-9-]+)\.html$/);
    if (match === null) {
        throw "No post match!";
    }
    return match[1];
}
function localStorageKey(post, k) {
    return `comments:${post}:${k}`;
}
function success(x) {
    return { ok: true, value: x };
}
function failure(error) {
    return { ok: false, error };
}
function statusFailure(what, resp) {
    return failure(react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
        what,
        ": ",
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("code", null,
            resp.status,
            " ",
            resp.statusText)));
}
async function fetchCommentsData(post) {
    const resp = await fetch(`/assets/comments/${post}.json`, { cache: 'no-cache' });
    if (resp.status === 404) {
        // no comments yet
        return success([]);
    }
    if (!resp.ok) {
        return statusFailure('Could not get fetch comments', resp);
    }
    const txt = await resp.text();
    return success(JSON.parse(txt));
}
async function newComment(post, data) {
    const tokenResp = await fetch("/comments-api", {
        method: "POST",
        body: JSON.stringify({ tag: "token" }),
    });
    if (!tokenResp.ok) {
        return statusFailure('Could not submit post', tokenResp);
    }
    const token = JSON.parse(await tokenResp.text());
    const body = { ...data, post_id: post, tag: "new", token };
    if (!body["password"]) {
        delete body["password"];
    }
    const resp = await fetch("/comments-api", {
        method: "POST",
        body: JSON.stringify(body),
    });
    if (!resp.ok) {
        if (resp.status == 422) {
            return failure(react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
                "Your post was detected as spam. Please ",
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: "mailto:f@mazzo.li" }, "email me"),
                " if this was a mistake."));
        }
        return statusFailure('Could not add new post', resp);
    }
    return JSON.parse(await resp.text());
}
async function deleteComment(post, id, password) {
    const resp = await fetch("/comments-api", {
        method: "POST",
        body: JSON.stringify({
            post_id: post,
            tag: "delete",
            comment_id: id,
            password: password,
        })
    });
    if (!resp.ok) {
        return statusFailure('Could not delete post', resp);
    }
    return success(undefined);
}
const Comment = (props) => {
    const { inCommentList, isOperator, refreshComments, scrollToTextarea, post, ...comment } = props;
    const bodyRef = react__WEBPACK_IMPORTED_MODULE_0__.useRef(null);
    react__WEBPACK_IMPORTED_MODULE_0__.useEffect(() => {
        if (bodyRef.current === null) {
            return;
        }
        let html = marked__WEBPACK_IMPORTED_MODULE_2__.marked.parse(katexify(comment.body));
        html = dompurify__WEBPACK_IMPORTED_MODULE_4__.sanitize(html, {
            ALLOWED_TAGS: ["em", "strong", "ul", "li", "ol", "code", "pre", "blockquote", "p", "a", "span"]
        });
        bodyRef.current.innerHTML = html;
        if (comment.id) {
            const hash = new URL(document.URL).hash;
            if (hash == `#${commentAnchor(comment.id)}`) {
                bodyRef.current.scrollIntoView();
            }
        }
    });
    const prefixBody = useDraftStore((state) => state.prefixBody);
    const date = new Date(comment.time);
    const twoDigits = (n) => (n > 9 ? "" : "0") + n.toString();
    const dateStr = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate() + 1)}`;
    const reply = (ev) => {
        ev.preventDefault();
        const author = comment.operator ? "**Francesco**, " : (comment.author ? `${comment.author}, ` : "Anonymous, ");
        let prefix = `> *${author}${dateStr}:*\n>\n`;
        for (const line of comment.body.split("\n")) {
            prefix += `> ${line}\n`;
        }
        prefix += "\n";
        prefixBody(post, prefix);
        scrollToTextarea && scrollToTextarea();
    };
    const author = comment.operator ?
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { className: "author operator" }, "Francesco") :
        (comment.author ? react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { className: "author" }, comment.author) : null);
    const doDeleteComment = (ev) => {
        ev.preventDefault();
        const password = prompt("Password");
        (async () => {
            await deleteComment(post, comment.id, password);
            await refreshComments();
        })();
    };
    return react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("div", null,
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("div", { className: "comment", id: commentAnchor(comment.id || "preview"), ref: bodyRef })),
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("div", { className: "footnotes footnotes-end-of-block", style: {
                padding: "0 0.25rem",
                borderTop: "none",
                fontSize: "1rem",
            } },
            author,
            " ",
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { className: 'comment-date' }, dateStr),
            " ",
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("br", null),
            comment.id &&
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("small", { style: { marginBottom: "0.5rem", display: "block" } },
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: "#", onClick: reply }, "Reply"),
                    " ",
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: `#${commentAnchor(comment.id)}` }, "Permalink"),
                    isOperator && react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
                        " ",
                        react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: "#", onClick: doDeleteComment }, "Delete")))),
        inCommentList && react__WEBPACK_IMPORTED_MODULE_0__.createElement("hr", { style: { marginBottom: "0.5rem" } }));
};
const useDraftStore = (0,zustand__WEBPACK_IMPORTED_MODULE_6__.create)((set) => ({
    author: "",
    setAuthor: (post, author) => set(() => {
        localStorage.setItem(localStorageKey(post, "author"), author);
        return { author };
    }),
    notificationsEmail: "",
    setNotificationsEmail: (post, notificationsEmail) => set(() => {
        localStorage.setItem(localStorageKey(post, "notificationsEmail"), notificationsEmail);
        return { notificationsEmail };
    }),
    body: "",
    setBody: (post, body) => set(() => {
        localStorage.setItem(localStorageKey(post, "body"), body);
        return { body };
    }),
    prefixBody: (post, prefix) => set((state) => {
        const body = prefix + state.body;
        localStorage.setItem(localStorageKey(post, "body"), body);
        return { body };
    }),
    password: "",
    setPassword: (post, password) => {
        return set(() => ({ password }));
    }
}));
function commentAnchor(id) {
    return `comment-${id}`;
}
const Submit = react__WEBPACK_IMPORTED_MODULE_0__.forwardRef(({ refreshComments, operator, post }, ref) => {
    const draft = useDraftStore((state) => ({ ...state }));
    const [state, setState] = react__WEBPACK_IMPORTED_MODULE_0__.useState({
        editing: true,
        status: "disarmed",
    });
    react__WEBPACK_IMPORTED_MODULE_0__.useEffect(() => {
        draft.setAuthor(post, localStorage.getItem(localStorageKey(post, "author")) || "");
        draft.setNotificationsEmail(post, localStorage.getItem(localStorageKey(post, "notificationsEmail")) || "");
        draft.setBody(post, localStorage.getItem(localStorageKey(post, "body")) || "");
    }, [post]);
    const setKey = (set) => (ev) => {
        draft[set](post, ev.target.value);
    };
    const onSubmit = (ev) => {
        ev.preventDefault();
        if (state.status === "disarmed") {
            setState((state) => { return { ...state, status: "armed" }; });
            return;
        }
        else if (state.status === "armed") {
            setState((state) => { return { ...state, status: "submitting" }; });
            (async () => {
                const data = {
                    author: draft.author,
                    body: draft.body,
                    password: draft.password,
                    notifications_email: draft.notificationsEmail,
                };
                const resp = await newComment(post, { ...data });
                if (resp.ok) {
                    draft.setBody(post, "");
                    setState((state) => { return { ...state, editing: true, status: "disarmed" }; });
                    location.hash = `#${commentAnchor(resp.value.id)}`;
                    await refreshComments();
                }
                else {
                    setState((state) => { return { ...state, error: resp.error }; });
                }
            })();
        }
        else if (state.status === "submitting") {
            // nothing to do            
        }
        else {
            impossible(state.status);
        }
    };
    const disarm = (ev) => {
        if (!ev.currentTarget.contains(ev.relatedTarget)) {
            setState(state => {
                return { ...state, status: "disarmed" };
            });
        }
    };
    return react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
        !state.editing && !state.error && react__WEBPACK_IMPORTED_MODULE_0__.createElement(Comment, { refreshComments: refreshComments, post: post, operator: operator, author: draft.author, body: draft.body, time: new Date().toISOString(), isOperator: false }),
        state.error ?
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { style: { color: "rgba(196, 4, 4, 1)", fontWeight: "bold", fontSize: "1.1em" } }, state.error) :
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("form", { className: "submit", style: {
                    display: "grid",
                    gridTemplateColumns: "50% 50%",
                    gridTemplateRows: "1.4rem auto 1.4rem",
                    rowGap: "0.25rem",
                    columnGap: "0.25rem",
                    marginBottom: "0.5rem",
                }, onSubmit: onSubmit, onBlur: disarm, tabIndex: 1 },
                state.editing && react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
                    operator ?
                        react__WEBPACK_IMPORTED_MODULE_0__.createElement("input", { placeholder: 'Password', type: 'password', style: {
                                gridColumnStart: "1",
                                gridColumnEnd: "3",
                                fontSize: "0.9rem",
                                padding: "0 0.25rem",
                            }, onChange: setKey("setPassword"), value: draft.password }) :
                        react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
                            react__WEBPACK_IMPORTED_MODULE_0__.createElement("input", { id: "author-name", placeholder: 'Name', style: {
                                    gridColumnStart: "1",
                                    gridColumnEnd: "2",
                                    fontSize: "0.9rem",
                                    padding: "0 0.25rem",
                                }, onChange: setKey("setAuthor"), value: draft.author }),
                            react__WEBPACK_IMPORTED_MODULE_0__.createElement("input", { id: "author-link", placeholder: 'Email for reply notifications', style: {
                                    gridColumnStart: "2",
                                    gridColumnEnd: "3",
                                    fontSize: "0.9rem",
                                    padding: "0 0.25rem",
                                }, onChange: setKey("setNotificationsEmail"), value: draft.notificationsEmail })),
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("textarea", { id: "comment-body", style: {
                            gridColumnStart: "1",
                            gridColumnEnd: "3",
                            resize: "vertical",
                            fontSize: "0.9rem",
                        }, rows: 7, value: draft.body, onChange: setKey("setBody"), ref: ref })),
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("button", { type: "submit", disabled: !draft.body || state.status === "submitting", style: { fontSize: "0.9rem" } }, state.status === "disarmed" ?
                    "Submit" :
                    state.status === "armed" ?
                        react__WEBPACK_IMPORTED_MODULE_0__.createElement("strong", null, "Are you sure?") :
                        state.status === "submitting" ?
                            "Submitting..." :
                            impossible(state.status)),
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("button", { disabled: !draft.body, onClick: (ev) => {
                        ev.preventDefault();
                        setState(state => {
                            return { ...state, editing: !state.editing };
                        });
                    }, style: { fontSize: "0.9rem" } }, state.editing ? "Preview" : "Edit")),
        (state.editing || state.error) &&
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("div", { className: "footnotes footnotes-end-of-block", style: {
                    padding: "0 0.25rem",
                    borderTop: "none",
                } },
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("p", null, "Providing a name is optional. You can also provide an email to get notifications on replies. If you do provide an email, it won't be publicly visible."),
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("p", null,
                    "Comments cannot be edited or deleted by you after submission, ",
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: "mailto:f@mazzo.li" }, "email me"),
                    " if you need to do so."),
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("p", null,
                    "The comment will be rendered using a limited ",
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("a", { href: "https://en.wikipedia.org/wiki/Markdown" }, "Markdown"),
                    ". You can input math by using ",
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("code", null, "$inline$"),
                    " or ",
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement("code", null, "$$block$$"),
                    " LaTeX syntax.")));
});
const Comments = (props) => {
    const { post } = props;
    const [comments, setComments] = react__WEBPACK_IMPORTED_MODULE_0__.useState({ loading: false, comments: [], firstLoaded: false });
    const loadComments = react__WEBPACK_IMPORTED_MODULE_0__.useCallback(() => {
        setComments((state) => { return { ...state, loading: true }; });
        (async () => {
            const comments = await fetchCommentsData(post);
            if (comments.ok) {
                setComments((state) => { return { ...state, loading: false, firstLoaded: true, comments: comments.value }; });
            }
            else {
                setComments((state) => { return { ...state, error: comments.error }; });
            }
        })();
    }, [post, setComments]);
    react__WEBPACK_IMPORTED_MODULE_0__.useEffect(loadComments, [loadComments]);
    const textareaRef = react__WEBPACK_IMPORTED_MODULE_0__.useRef(null);
    const scrollToTextarea = react__WEBPACK_IMPORTED_MODULE_0__.useCallback(() => {
        if (textareaRef.current) {
            textareaRef.current.scrollIntoView();
        }
    }, [textareaRef]);
    return react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("hr", null),
        react__WEBPACK_IMPORTED_MODULE_0__.createElement("h3", { style: {
                fontStyle: "italic",
                marginTop: "0",
            } },
            "Comments",
            comments.loading && !comments.error &&
                react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { style: { color: "rgba(0,0,0,0.5)" } },
                    " ",
                    comments.firstLoaded ? "(refreshing...)" : "(loading...)")),
        comments.error ?
            react__WEBPACK_IMPORTED_MODULE_0__.createElement("span", { style: { color: "rgba(196, 4, 4, 1)", fontWeight: "bold", fontSize: "1.1em" } }, comments.error) :
            react__WEBPACK_IMPORTED_MODULE_0__.createElement(react__WEBPACK_IMPORTED_MODULE_0__.Fragment, null,
                comments.comments.map(comment => react__WEBPACK_IMPORTED_MODULE_0__.createElement(Comment, { post: post, refreshComments: loadComments, key: comment.id, inCommentList: true, isOperator: props.operator, scrollToTextarea: scrollToTextarea, ...comment })),
                comments.firstLoaded &&
                    react__WEBPACK_IMPORTED_MODULE_0__.createElement(Submit, { ref: textareaRef, refreshComments: loadComments, ...props })));
};
function run(container) {
    marked__WEBPACK_IMPORTED_MODULE_2__.marked.use((0,marked_smartypants__WEBPACK_IMPORTED_MODULE_3__.markedSmartypants)());
    const operator = new URL(document.URL).searchParams.has("operator");
    const post = parsePost();
    const root = react_dom_client__WEBPACK_IMPORTED_MODULE_1__.createRoot(container);
    root.render(react__WEBPACK_IMPORTED_MODULE_0__.createElement(Comments, { operator: operator, post: post }));
}


/***/ }

}]);
//# sourceMappingURL=data:application/json;charset=utf-8;base64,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LDZCQUE2Qiw4Q0FBaUI7QUFDOUM7QUFDQTtBQUNBO0FBQ0EsS0FBSztBQUNMLFdBQVcsZ0RBQW1CLENBQUMsMkNBQWM7QUFDN0MsUUFBUSxnREFBbUI7QUFDM0IsUUFBUSxnREFBbUIsU0FBUztBQUNwQztBQUNBO0FBQ0EsZUFBZTtBQUNmO0FBQ0E7QUFDQSxnQkFBZ0IsZ0RBQW1CLFdBQVcsU0FBUyw0QkFBNEI7QUFDbkY7QUFDQTtBQUNBO0FBQ0EsWUFBWSxnREFBbUIsV0FBVyxTQUFTLHNFQUFzRTtBQUN6SCxZQUFZLGdEQUFtQixDQUFDLDJDQUFjO0FBQzlDLGlEQUFpRCxnREFBbUIsWUFBWSw2SkFBNko7QUFDN087QUFDQSxvQkFBb0IsZ0RBQW1CLFdBQVcsMkRBQTJEO0FBQzdHO0FBQ087QUFDUCxJQUFJLDBDQUFhLEtBQUsscUVBQWlCO0FBQ3ZDO0FBQ0E7QUFDQSxpQkFBaUIsd0RBQW1CO0FBQ3BDLGdCQUFnQixnREFBbUIsYUFBYSxnQ0FBZ0M7QUFDaEYiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly93ZWJzaXRlLy4vdHMvY29tbWVudHMudHN4Il0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCAqIGFzIFJlYWN0IGZyb20gXCJyZWFjdFwiO1xuaW1wb3J0ICogYXMgUmVhY3RET00gZnJvbSBcInJlYWN0LWRvbS9jbGllbnRcIjtcbmltcG9ydCAqIGFzIG1hcmtlZCBmcm9tIFwibWFya2VkXCI7XG5pbXBvcnQgeyBtYXJrZWRTbWFydHlwYW50cyB9IGZyb20gXCJtYXJrZWQtc21hcnR5cGFudHNcIjtcbmltcG9ydCAqIGFzIGRvbXB1cmlmeSBmcm9tIFwiZG9tcHVyaWZ5XCI7XG5pbXBvcnQgKiBhcyBrYXRleCBmcm9tIFwia2F0ZXhcIjtcbmltcG9ydCB7IGNyZWF0ZSB9IGZyb20gXCJ6dXN0YW5kXCI7XG5mdW5jdGlvbiBrYXRleGlmeSh0ZXh0KSB7XG4gICAgY29uc3Qga2F0ZXhPcHRzID0ge1xuICAgICAgICBtYWNyb3M6IFtdLFxuICAgICAgICB0aHJvd09uRXJyb3I6IGZhbHNlLFxuICAgIH07XG4gICAgcmV0dXJuIHRleHRcbiAgICAgICAgLnJlcGxhY2VBbGwoL1xcJFxcJFteXFwkXSpcXCRcXCQvZywgKHN1YnN0cikgPT4ga2F0ZXgucmVuZGVyVG9TdHJpbmcoc3Vic3RyLnNsaWNlKDIsIC0yKSwge1xuICAgICAgICAuLi5rYXRleE9wdHMsXG4gICAgICAgIGRpc3BsYXlNb2RlOiB0cnVlLFxuICAgIH0pKVxuICAgICAgICAucmVwbGFjZUFsbCgvXFwkW15cXCRdKlxcJC9nLCAoc3Vic3RyKSA9PiBrYXRleC5yZW5kZXJUb1N0cmluZyhzdWJzdHIuc2xpY2UoMSwgLTEpLCB7XG4gICAgICAgIC4uLmthdGV4T3B0cyxcbiAgICAgICAgZGlzcGxheU1vZGU6IGZhbHNlLFxuICAgIH0pKTtcbn1cbmZ1bmN0aW9uIGltcG9zc2libGUoXykge1xuICAgIHRocm93IFwiSW1wb3NzaWJsZVwiO1xufVxuZnVuY3Rpb24gcGFyc2VQb3N0KCkge1xuICAgIGNvbnN0IHVybCA9IG5ldyBVUkwoZG9jdW1lbnQuVVJMKTtcbiAgICBjb25zdCBtYXRjaCA9IHVybC5wYXRobmFtZS5tYXRjaCgvXlxcL3Bvc3RzXFwvKFthLXpBLVowLTktXSspXFwuaHRtbCQvKTtcbiAgICBpZiAobWF0Y2ggPT09IG51bGwpIHtcbiAgICAgICAgdGhyb3cgXCJObyBwb3N0IG1hdGNoIVwiO1xuICAgIH1cbiAgICByZXR1cm4gbWF0Y2hbMV07XG59XG5mdW5jdGlvbiBsb2NhbFN0b3JhZ2VLZXkocG9zdCwgaykge1xuICAgIHJldHVybiBgY29tbWVudHM6JHtwb3N0fToke2t9YDtcbn1cbmZ1bmN0aW9uIHN1Y2Nlc3MoeCkge1xuICAgIHJldHVybiB7IG9rOiB0cnVlLCB2YWx1ZTogeCB9O1xufVxuZnVuY3Rpb24gZmFpbHVyZShlcnJvcikge1xuICAgIHJldHVybiB7IG9rOiBmYWxzZSwgZXJyb3IgfTtcbn1cbmZ1bmN0aW9uIHN0YXR1c0ZhaWx1cmUod2hhdCwgcmVzcCkge1xuICAgIHJldHVybiBmYWlsdXJlKFJlYWN0LmNyZWF0ZUVsZW1lbnQoUmVhY3QuRnJhZ21lbnQsIG51bGwsXG4gICAgICAgIHdoYXQsXG4gICAgICAgIFwiOiBcIixcbiAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImNvZGVcIiwgbnVsbCxcbiAgICAgICAgICAgIHJlc3Auc3RhdHVzLFxuICAgICAgICAgICAgXCIgXCIsXG4gICAgICAgICAgICByZXNwLnN0YXR1c1RleHQpKSk7XG59XG5hc3luYyBmdW5jdGlvbiBmZXRjaENvbW1lbnRzRGF0YShwb3N0KSB7XG4gICAgY29uc3QgcmVzcCA9IGF3YWl0IGZldGNoKGAvYXNzZXRzL2NvbW1lbnRzLyR7cG9zdH0uanNvbmAsIHsgY2FjaGU6ICduby1jYWNoZScgfSk7XG4gICAgaWYgKHJlc3Auc3RhdHVzID09PSA0MDQpIHtcbiAgICAgICAgLy8gbm8gY29tbWVudHMgeWV0XG4gICAgICAgIHJldHVybiBzdWNjZXNzKFtdKTtcbiAgICB9XG4gICAgaWYgKCFyZXNwLm9rKSB7XG4gICAgICAgIHJldHVybiBzdGF0dXNGYWlsdXJlKCdDb3VsZCBub3QgZ2V0IGZldGNoIGNvbW1lbnRzJywgcmVzcCk7XG4gICAgfVxuICAgIGNvbnN0IHR4dCA9IGF3YWl0IHJlc3AudGV4dCgpO1xuICAgIHJldHVybiBzdWNjZXNzKEpTT04ucGFyc2UodHh0KSk7XG59XG5hc3luYyBmdW5jdGlvbiBuZXdDb21tZW50KHBvc3QsIGRhdGEpIHtcbiAgICBjb25zdCB0b2tlblJlc3AgPSBhd2FpdCBmZXRjaChcIi9jb21tZW50cy1hcGlcIiwge1xuICAgICAgICBtZXRob2Q6IFwiUE9TVFwiLFxuICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHRhZzogXCJ0b2tlblwiIH0pLFxuICAgIH0pO1xuICAgIGlmICghdG9rZW5SZXNwLm9rKSB7XG4gICAgICAgIHJldHVybiBzdGF0dXNGYWlsdXJlKCdDb3VsZCBub3Qgc3VibWl0IHBvc3QnLCB0b2tlblJlc3ApO1xuICAgIH1cbiAgICBjb25zdCB0b2tlbiA9IEpTT04ucGFyc2UoYXdhaXQgdG9rZW5SZXNwLnRleHQoKSk7XG4gICAgY29uc3QgYm9keSA9IHsgLi4uZGF0YSwgcG9zdF9pZDogcG9zdCwgdGFnOiBcIm5ld1wiLCB0b2tlbiB9O1xuICAgIGlmICghYm9keVtcInBhc3N3b3JkXCJdKSB7XG4gICAgICAgIGRlbGV0ZSBib2R5W1wicGFzc3dvcmRcIl07XG4gICAgfVxuICAgIGNvbnN0IHJlc3AgPSBhd2FpdCBmZXRjaChcIi9jb21tZW50cy1hcGlcIiwge1xuICAgICAgICBtZXRob2Q6IFwiUE9TVFwiLFxuICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeShib2R5KSxcbiAgICB9KTtcbiAgICBpZiAoIXJlc3Aub2spIHtcbiAgICAgICAgaWYgKHJlc3Auc3RhdHVzID09IDQyMikge1xuICAgICAgICAgICAgcmV0dXJuIGZhaWx1cmUoUmVhY3QuY3JlYXRlRWxlbWVudChSZWFjdC5GcmFnbWVudCwgbnVsbCxcbiAgICAgICAgICAgICAgICBcIllvdXIgcG9zdCB3YXMgZGV0ZWN0ZWQgYXMgc3BhbS4gUGxlYXNlIFwiLFxuICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJhXCIsIHsgaHJlZjogXCJtYWlsdG86ZkBtYXp6by5saVwiIH0sIFwiZW1haWwgbWVcIiksXG4gICAgICAgICAgICAgICAgXCIgaWYgdGhpcyB3YXMgYSBtaXN0YWtlLlwiKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIHN0YXR1c0ZhaWx1cmUoJ0NvdWxkIG5vdCBhZGQgbmV3IHBvc3QnLCByZXNwKTtcbiAgICB9XG4gICAgcmV0dXJuIEpTT04ucGFyc2UoYXdhaXQgcmVzcC50ZXh0KCkpO1xufVxuYXN5bmMgZnVuY3Rpb24gZGVsZXRlQ29tbWVudChwb3N0LCBpZCwgcGFzc3dvcmQpIHtcbiAgICBjb25zdCByZXNwID0gYXdhaXQgZmV0Y2goXCIvY29tbWVudHMtYXBpXCIsIHtcbiAgICAgICAgbWV0aG9kOiBcIlBPU1RcIixcbiAgICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoe1xuICAgICAgICAgICAgcG9zdF9pZDogcG9zdCxcbiAgICAgICAgICAgIHRhZzogXCJkZWxldGVcIixcbiAgICAgICAgICAgIGNvbW1lbnRfaWQ6IGlkLFxuICAgICAgICAgICAgcGFzc3dvcmQ6IHBhc3N3b3JkLFxuICAgICAgICB9KVxuICAgIH0pO1xuICAgIGlmICghcmVzcC5vaykge1xuICAgICAgICByZXR1cm4gc3RhdHVzRmFpbHVyZSgnQ291bGQgbm90IGRlbGV0ZSBwb3N0JywgcmVzcCk7XG4gICAgfVxuICAgIHJldHVybiBzdWNjZXNzKHVuZGVmaW5lZCk7XG59XG5jb25zdCBDb21tZW50ID0gKHByb3BzKSA9PiB7XG4gICAgY29uc3QgeyBpbkNvbW1lbnRMaXN0LCBpc09wZXJhdG9yLCByZWZyZXNoQ29tbWVudHMsIHNjcm9sbFRvVGV4dGFyZWEsIHBvc3QsIC4uLmNvbW1lbnQgfSA9IHByb3BzO1xuICAgIGNvbnN0IGJvZHlSZWYgPSBSZWFjdC51c2VSZWYobnVsbCk7XG4gICAgUmVhY3QudXNlRWZmZWN0KCgpID0+IHtcbiAgICAgICAgaWYgKGJvZHlSZWYuY3VycmVudCA9PT0gbnVsbCkge1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGxldCBodG1sID0gbWFya2VkLm1hcmtlZC5wYXJzZShrYXRleGlmeShjb21tZW50LmJvZHkpKTtcbiAgICAgICAgaHRtbCA9IGRvbXB1cmlmeS5zYW5pdGl6ZShodG1sLCB7XG4gICAgICAgICAgICBBTExPV0VEX1RBR1M6IFtcImVtXCIsIFwic3Ryb25nXCIsIFwidWxcIiwgXCJsaVwiLCBcIm9sXCIsIFwiY29kZVwiLCBcInByZVwiLCBcImJsb2NrcXVvdGVcIiwgXCJwXCIsIFwiYVwiLCBcInNwYW5cIl1cbiAgICAgICAgfSk7XG4gICAgICAgIGJvZHlSZWYuY3VycmVudC5pbm5lckhUTUwgPSBodG1sO1xuICAgICAgICBpZiAoY29tbWVudC5pZCkge1xuICAgICAgICAgICAgY29uc3QgaGFzaCA9IG5ldyBVUkwoZG9jdW1lbnQuVVJMKS5oYXNoO1xuICAgICAgICAgICAgaWYgKGhhc2ggPT0gYCMke2NvbW1lbnRBbmNob3IoY29tbWVudC5pZCl9YCkge1xuICAgICAgICAgICAgICAgIGJvZHlSZWYuY3VycmVudC5zY3JvbGxJbnRvVmlldygpO1xuICAgICAgICAgICAgfVxuICAgICAgICB9XG4gICAgfSk7XG4gICAgY29uc3QgcHJlZml4Qm9keSA9IHVzZURyYWZ0U3RvcmUoKHN0YXRlKSA9PiBzdGF0ZS5wcmVmaXhCb2R5KTtcbiAgICBjb25zdCBkYXRlID0gbmV3IERhdGUoY29tbWVudC50aW1lKTtcbiAgICBjb25zdCB0d29EaWdpdHMgPSAobikgPT4gKG4gPiA5ID8gXCJcIiA6IFwiMFwiKSArIG4udG9TdHJpbmcoKTtcbiAgICBjb25zdCBkYXRlU3RyID0gYCR7ZGF0ZS5nZXRGdWxsWWVhcigpfS0ke3R3b0RpZ2l0cyhkYXRlLmdldE1vbnRoKCkgKyAxKX0tJHt0d29EaWdpdHMoZGF0ZS5nZXREYXRlKCkgKyAxKX1gO1xuICAgIGNvbnN0IHJlcGx5ID0gKGV2KSA9PiB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGF1dGhvciA9IGNvbW1lbnQub3BlcmF0b3IgPyBcIioqRnJhbmNlc2NvKiosIFwiIDogKGNvbW1lbnQuYXV0aG9yID8gYCR7Y29tbWVudC5hdXRob3J9LCBgIDogXCJBbm9ueW1vdXMsIFwiKTtcbiAgICAgICAgbGV0IHByZWZpeCA9IGA+ICoke2F1dGhvcn0ke2RhdGVTdHJ9OipcXG4+XFxuYDtcbiAgICAgICAgZm9yIChjb25zdCBsaW5lIG9mIGNvbW1lbnQuYm9keS5zcGxpdChcIlxcblwiKSkge1xuICAgICAgICAgICAgcHJlZml4ICs9IGA+ICR7bGluZX1cXG5gO1xuICAgICAgICB9XG4gICAgICAgIHByZWZpeCArPSBcIlxcblwiO1xuICAgICAgICBwcmVmaXhCb2R5KHBvc3QsIHByZWZpeCk7XG4gICAgICAgIHNjcm9sbFRvVGV4dGFyZWEgJiYgc2Nyb2xsVG9UZXh0YXJlYSgpO1xuICAgIH07XG4gICAgY29uc3QgYXV0aG9yID0gY29tbWVudC5vcGVyYXRvciA/XG4gICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzcGFuXCIsIHsgY2xhc3NOYW1lOiBcImF1dGhvciBvcGVyYXRvclwiIH0sIFwiRnJhbmNlc2NvXCIpIDpcbiAgICAgICAgKGNvbW1lbnQuYXV0aG9yID8gUmVhY3QuY3JlYXRlRWxlbWVudChcInNwYW5cIiwgeyBjbGFzc05hbWU6IFwiYXV0aG9yXCIgfSwgY29tbWVudC5hdXRob3IpIDogbnVsbCk7XG4gICAgY29uc3QgZG9EZWxldGVDb21tZW50ID0gKGV2KSA9PiB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IHBhc3N3b3JkID0gcHJvbXB0KFwiUGFzc3dvcmRcIik7XG4gICAgICAgIChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBhd2FpdCBkZWxldGVDb21tZW50KHBvc3QsIGNvbW1lbnQuaWQsIHBhc3N3b3JkKTtcbiAgICAgICAgICAgIGF3YWl0IHJlZnJlc2hDb21tZW50cygpO1xuICAgICAgICB9KSgpO1xuICAgIH07XG4gICAgcmV0dXJuIFJlYWN0LmNyZWF0ZUVsZW1lbnQoUmVhY3QuRnJhZ21lbnQsIG51bGwsXG4gICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJkaXZcIiwgbnVsbCxcbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJkaXZcIiwgeyBjbGFzc05hbWU6IFwiY29tbWVudFwiLCBpZDogY29tbWVudEFuY2hvcihjb21tZW50LmlkIHx8IFwicHJldmlld1wiKSwgcmVmOiBib2R5UmVmIH0pKSxcbiAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImRpdlwiLCB7IGNsYXNzTmFtZTogXCJmb290bm90ZXMgZm9vdG5vdGVzLWVuZC1vZi1ibG9ja1wiLCBzdHlsZToge1xuICAgICAgICAgICAgICAgIHBhZGRpbmc6IFwiMCAwLjI1cmVtXCIsXG4gICAgICAgICAgICAgICAgYm9yZGVyVG9wOiBcIm5vbmVcIixcbiAgICAgICAgICAgICAgICBmb250U2l6ZTogXCIxcmVtXCIsXG4gICAgICAgICAgICB9IH0sXG4gICAgICAgICAgICBhdXRob3IsXG4gICAgICAgICAgICBcIiBcIixcbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzcGFuXCIsIHsgY2xhc3NOYW1lOiAnY29tbWVudC1kYXRlJyB9LCBkYXRlU3RyKSxcbiAgICAgICAgICAgIFwiIFwiLFxuICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImJyXCIsIG51bGwpLFxuICAgICAgICAgICAgY29tbWVudC5pZCAmJlxuICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzbWFsbFwiLCB7IHN0eWxlOiB7IG1hcmdpbkJvdHRvbTogXCIwLjVyZW1cIiwgZGlzcGxheTogXCJibG9ja1wiIH0gfSxcbiAgICAgICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImFcIiwgeyBocmVmOiBcIiNcIiwgb25DbGljazogcmVwbHkgfSwgXCJSZXBseVwiKSxcbiAgICAgICAgICAgICAgICAgICAgXCIgXCIsXG4gICAgICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJhXCIsIHsgaHJlZjogYCMke2NvbW1lbnRBbmNob3IoY29tbWVudC5pZCl9YCB9LCBcIlBlcm1hbGlua1wiKSxcbiAgICAgICAgICAgICAgICAgICAgaXNPcGVyYXRvciAmJiBSZWFjdC5jcmVhdGVFbGVtZW50KFJlYWN0LkZyYWdtZW50LCBudWxsLFxuICAgICAgICAgICAgICAgICAgICAgICAgXCIgXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwiYVwiLCB7IGhyZWY6IFwiI1wiLCBvbkNsaWNrOiBkb0RlbGV0ZUNvbW1lbnQgfSwgXCJEZWxldGVcIikpKSksXG4gICAgICAgIGluQ29tbWVudExpc3QgJiYgUmVhY3QuY3JlYXRlRWxlbWVudChcImhyXCIsIHsgc3R5bGU6IHsgbWFyZ2luQm90dG9tOiBcIjAuNXJlbVwiIH0gfSkpO1xufTtcbmNvbnN0IHVzZURyYWZ0U3RvcmUgPSBjcmVhdGUoKHNldCkgPT4gKHtcbiAgICBhdXRob3I6IFwiXCIsXG4gICAgc2V0QXV0aG9yOiAocG9zdCwgYXV0aG9yKSA9PiBzZXQoKCkgPT4ge1xuICAgICAgICBsb2NhbFN0b3JhZ2Uuc2V0SXRlbShsb2NhbFN0b3JhZ2VLZXkocG9zdCwgXCJhdXRob3JcIiksIGF1dGhvcik7XG4gICAgICAgIHJldHVybiB7IGF1dGhvciB9O1xuICAgIH0pLFxuICAgIG5vdGlmaWNhdGlvbnNFbWFpbDogXCJcIixcbiAgICBzZXROb3RpZmljYXRpb25zRW1haWw6IChwb3N0LCBub3RpZmljYXRpb25zRW1haWwpID0+IHNldCgoKSA9PiB7XG4gICAgICAgIGxvY2FsU3RvcmFnZS5zZXRJdGVtKGxvY2FsU3RvcmFnZUtleShwb3N0LCBcIm5vdGlmaWNhdGlvbnNFbWFpbFwiKSwgbm90aWZpY2F0aW9uc0VtYWlsKTtcbiAgICAgICAgcmV0dXJuIHsgbm90aWZpY2F0aW9uc0VtYWlsIH07XG4gICAgfSksXG4gICAgYm9keTogXCJcIixcbiAgICBzZXRCb2R5OiAocG9zdCwgYm9keSkgPT4gc2V0KCgpID0+IHtcbiAgICAgICAgbG9jYWxTdG9yYWdlLnNldEl0ZW0obG9jYWxTdG9yYWdlS2V5KHBvc3QsIFwiYm9keVwiKSwgYm9keSk7XG4gICAgICAgIHJldHVybiB7IGJvZHkgfTtcbiAgICB9KSxcbiAgICBwcmVmaXhCb2R5OiAocG9zdCwgcHJlZml4KSA9PiBzZXQoKHN0YXRlKSA9PiB7XG4gICAgICAgIGNvbnN0IGJvZHkgPSBwcmVmaXggKyBzdGF0ZS5ib2R5O1xuICAgICAgICBsb2NhbFN0b3JhZ2Uuc2V0SXRlbShsb2NhbFN0b3JhZ2VLZXkocG9zdCwgXCJib2R5XCIpLCBib2R5KTtcbiAgICAgICAgcmV0dXJuIHsgYm9keSB9O1xuICAgIH0pLFxuICAgIHBhc3N3b3JkOiBcIlwiLFxuICAgIHNldFBhc3N3b3JkOiAocG9zdCwgcGFzc3dvcmQpID0+IHtcbiAgICAgICAgcmV0dXJuIHNldCgoKSA9PiAoeyBwYXNzd29yZCB9KSk7XG4gICAgfVxufSkpO1xuZnVuY3Rpb24gY29tbWVudEFuY2hvcihpZCkge1xuICAgIHJldHVybiBgY29tbWVudC0ke2lkfWA7XG59XG5jb25zdCBTdWJtaXQgPSBSZWFjdC5mb3J3YXJkUmVmKCh7IHJlZnJlc2hDb21tZW50cywgb3BlcmF0b3IsIHBvc3QgfSwgcmVmKSA9PiB7XG4gICAgY29uc3QgZHJhZnQgPSB1c2VEcmFmdFN0b3JlKChzdGF0ZSkgPT4gKHsgLi4uc3RhdGUgfSkpO1xuICAgIGNvbnN0IFtzdGF0ZSwgc2V0U3RhdGVdID0gUmVhY3QudXNlU3RhdGUoe1xuICAgICAgICBlZGl0aW5nOiB0cnVlLFxuICAgICAgICBzdGF0dXM6IFwiZGlzYXJtZWRcIixcbiAgICB9KTtcbiAgICBSZWFjdC51c2VFZmZlY3QoKCkgPT4ge1xuICAgICAgICBkcmFmdC5zZXRBdXRob3IocG9zdCwgbG9jYWxTdG9yYWdlLmdldEl0ZW0obG9jYWxTdG9yYWdlS2V5KHBvc3QsIFwiYXV0aG9yXCIpKSB8fCBcIlwiKTtcbiAgICAgICAgZHJhZnQuc2V0Tm90aWZpY2F0aW9uc0VtYWlsKHBvc3QsIGxvY2FsU3RvcmFnZS5nZXRJdGVtKGxvY2FsU3RvcmFnZUtleShwb3N0LCBcIm5vdGlmaWNhdGlvbnNFbWFpbFwiKSkgfHwgXCJcIik7XG4gICAgICAgIGRyYWZ0LnNldEJvZHkocG9zdCwgbG9jYWxTdG9yYWdlLmdldEl0ZW0obG9jYWxTdG9yYWdlS2V5KHBvc3QsIFwiYm9keVwiKSkgfHwgXCJcIik7XG4gICAgfSwgW3Bvc3RdKTtcbiAgICBjb25zdCBzZXRLZXkgPSAoc2V0KSA9PiAoZXYpID0+IHtcbiAgICAgICAgZHJhZnRbc2V0XShwb3N0LCBldi50YXJnZXQudmFsdWUpO1xuICAgIH07XG4gICAgY29uc3Qgb25TdWJtaXQgPSAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHN0YXRlLnN0YXR1cyA9PT0gXCJkaXNhcm1lZFwiKSB7XG4gICAgICAgICAgICBzZXRTdGF0ZSgoc3RhdGUpID0+IHsgcmV0dXJuIHsgLi4uc3RhdGUsIHN0YXR1czogXCJhcm1lZFwiIH07IH0pO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGVsc2UgaWYgKHN0YXRlLnN0YXR1cyA9PT0gXCJhcm1lZFwiKSB7XG4gICAgICAgICAgICBzZXRTdGF0ZSgoc3RhdGUpID0+IHsgcmV0dXJuIHsgLi4uc3RhdGUsIHN0YXR1czogXCJzdWJtaXR0aW5nXCIgfTsgfSk7XG4gICAgICAgICAgICAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgICAgIGNvbnN0IGRhdGEgPSB7XG4gICAgICAgICAgICAgICAgICAgIGF1dGhvcjogZHJhZnQuYXV0aG9yLFxuICAgICAgICAgICAgICAgICAgICBib2R5OiBkcmFmdC5ib2R5LFxuICAgICAgICAgICAgICAgICAgICBwYXNzd29yZDogZHJhZnQucGFzc3dvcmQsXG4gICAgICAgICAgICAgICAgICAgIG5vdGlmaWNhdGlvbnNfZW1haWw6IGRyYWZ0Lm5vdGlmaWNhdGlvbnNFbWFpbCxcbiAgICAgICAgICAgICAgICB9O1xuICAgICAgICAgICAgICAgIGNvbnN0IHJlc3AgPSBhd2FpdCBuZXdDb21tZW50KHBvc3QsIHsgLi4uZGF0YSB9KTtcbiAgICAgICAgICAgICAgICBpZiAocmVzcC5vaykge1xuICAgICAgICAgICAgICAgICAgICBkcmFmdC5zZXRCb2R5KHBvc3QsIFwiXCIpO1xuICAgICAgICAgICAgICAgICAgICBzZXRTdGF0ZSgoc3RhdGUpID0+IHsgcmV0dXJuIHsgLi4uc3RhdGUsIGVkaXRpbmc6IHRydWUsIHN0YXR1czogXCJkaXNhcm1lZFwiIH07IH0pO1xuICAgICAgICAgICAgICAgICAgICBsb2NhdGlvbi5oYXNoID0gYCMke2NvbW1lbnRBbmNob3IocmVzcC52YWx1ZS5pZCl9YDtcbiAgICAgICAgICAgICAgICAgICAgYXdhaXQgcmVmcmVzaENvbW1lbnRzKCk7XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBzZXRTdGF0ZSgoc3RhdGUpID0+IHsgcmV0dXJuIHsgLi4uc3RhdGUsIGVycm9yOiByZXNwLmVycm9yIH07IH0pO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0pKCk7XG4gICAgICAgIH1cbiAgICAgICAgZWxzZSBpZiAoc3RhdGUuc3RhdHVzID09PSBcInN1Ym1pdHRpbmdcIikge1xuICAgICAgICAgICAgLy8gbm90aGluZyB0byBkbyAgICAgICAgICAgIFxuICAgICAgICB9XG4gICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgaW1wb3NzaWJsZShzdGF0ZS5zdGF0dXMpO1xuICAgICAgICB9XG4gICAgfTtcbiAgICBjb25zdCBkaXNhcm0gPSAoZXYpID0+IHtcbiAgICAgICAgaWYgKCFldi5jdXJyZW50VGFyZ2V0LmNvbnRhaW5zKGV2LnJlbGF0ZWRUYXJnZXQpKSB7XG4gICAgICAgICAgICBzZXRTdGF0ZShzdGF0ZSA9PiB7XG4gICAgICAgICAgICAgICAgcmV0dXJuIHsgLi4uc3RhdGUsIHN0YXR1czogXCJkaXNhcm1lZFwiIH07XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgIH07XG4gICAgcmV0dXJuIFJlYWN0LmNyZWF0ZUVsZW1lbnQoUmVhY3QuRnJhZ21lbnQsIG51bGwsXG4gICAgICAgICFzdGF0ZS5lZGl0aW5nICYmICFzdGF0ZS5lcnJvciAmJiBSZWFjdC5jcmVhdGVFbGVtZW50KENvbW1lbnQsIHsgcmVmcmVzaENvbW1lbnRzOiByZWZyZXNoQ29tbWVudHMsIHBvc3Q6IHBvc3QsIG9wZXJhdG9yOiBvcGVyYXRvciwgYXV0aG9yOiBkcmFmdC5hdXRob3IsIGJvZHk6IGRyYWZ0LmJvZHksIHRpbWU6IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKSwgaXNPcGVyYXRvcjogZmFsc2UgfSksXG4gICAgICAgIHN0YXRlLmVycm9yID9cbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzcGFuXCIsIHsgc3R5bGU6IHsgY29sb3I6IFwicmdiYSgxOTYsIDQsIDQsIDEpXCIsIGZvbnRXZWlnaHQ6IFwiYm9sZFwiLCBmb250U2l6ZTogXCIxLjFlbVwiIH0gfSwgc3RhdGUuZXJyb3IpIDpcbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJmb3JtXCIsIHsgY2xhc3NOYW1lOiBcInN1Ym1pdFwiLCBzdHlsZToge1xuICAgICAgICAgICAgICAgICAgICBkaXNwbGF5OiBcImdyaWRcIixcbiAgICAgICAgICAgICAgICAgICAgZ3JpZFRlbXBsYXRlQ29sdW1uczogXCI1MCUgNTAlXCIsXG4gICAgICAgICAgICAgICAgICAgIGdyaWRUZW1wbGF0ZVJvd3M6IFwiMS40cmVtIGF1dG8gMS40cmVtXCIsXG4gICAgICAgICAgICAgICAgICAgIHJvd0dhcDogXCIwLjI1cmVtXCIsXG4gICAgICAgICAgICAgICAgICAgIGNvbHVtbkdhcDogXCIwLjI1cmVtXCIsXG4gICAgICAgICAgICAgICAgICAgIG1hcmdpbkJvdHRvbTogXCIwLjVyZW1cIixcbiAgICAgICAgICAgICAgICB9LCBvblN1Ym1pdDogb25TdWJtaXQsIG9uQmx1cjogZGlzYXJtLCB0YWJJbmRleDogMSB9LFxuICAgICAgICAgICAgICAgIHN0YXRlLmVkaXRpbmcgJiYgUmVhY3QuY3JlYXRlRWxlbWVudChSZWFjdC5GcmFnbWVudCwgbnVsbCxcbiAgICAgICAgICAgICAgICAgICAgb3BlcmF0b3IgP1xuICAgICAgICAgICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImlucHV0XCIsIHsgcGxhY2Vob2xkZXI6ICdQYXNzd29yZCcsIHR5cGU6ICdwYXNzd29yZCcsIHN0eWxlOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGdyaWRDb2x1bW5TdGFydDogXCIxXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGdyaWRDb2x1bW5FbmQ6IFwiM1wiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb250U2l6ZTogXCIwLjlyZW1cIixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcGFkZGluZzogXCIwIDAuMjVyZW1cIixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9LCBvbkNoYW5nZTogc2V0S2V5KFwic2V0UGFzc3dvcmRcIiksIHZhbHVlOiBkcmFmdC5wYXNzd29yZCB9KSA6XG4gICAgICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFJlYWN0LkZyYWdtZW50LCBudWxsLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJpbnB1dFwiLCB7IGlkOiBcImF1dGhvci1uYW1lXCIsIHBsYWNlaG9sZGVyOiAnTmFtZScsIHN0eWxlOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBncmlkQ29sdW1uU3RhcnQ6IFwiMVwiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZ3JpZENvbHVtbkVuZDogXCIyXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb250U2l6ZTogXCIwLjlyZW1cIixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBhZGRpbmc6IFwiMCAwLjI1cmVtXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sIG9uQ2hhbmdlOiBzZXRLZXkoXCJzZXRBdXRob3JcIiksIHZhbHVlOiBkcmFmdC5hdXRob3IgfSksXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImlucHV0XCIsIHsgaWQ6IFwiYXV0aG9yLWxpbmtcIiwgcGxhY2Vob2xkZXI6ICdFbWFpbCBmb3IgcmVwbHkgbm90aWZpY2F0aW9ucycsIHN0eWxlOiB7XG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBncmlkQ29sdW1uU3RhcnQ6IFwiMlwiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgZ3JpZENvbHVtbkVuZDogXCIzXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBmb250U2l6ZTogXCIwLjlyZW1cIixcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHBhZGRpbmc6IFwiMCAwLjI1cmVtXCIsXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0sIG9uQ2hhbmdlOiBzZXRLZXkoXCJzZXROb3RpZmljYXRpb25zRW1haWxcIiksIHZhbHVlOiBkcmFmdC5ub3RpZmljYXRpb25zRW1haWwgfSkpLFxuICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwidGV4dGFyZWFcIiwgeyBpZDogXCJjb21tZW50LWJvZHlcIiwgc3R5bGU6IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBncmlkQ29sdW1uU3RhcnQ6IFwiMVwiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGdyaWRDb2x1bW5FbmQ6IFwiM1wiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHJlc2l6ZTogXCJ2ZXJ0aWNhbFwiLFxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGZvbnRTaXplOiBcIjAuOXJlbVwiLFxuICAgICAgICAgICAgICAgICAgICAgICAgfSwgcm93czogNywgdmFsdWU6IGRyYWZ0LmJvZHksIG9uQ2hhbmdlOiBzZXRLZXkoXCJzZXRCb2R5XCIpLCByZWY6IHJlZiB9KSksXG4gICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImJ1dHRvblwiLCB7IHR5cGU6IFwic3VibWl0XCIsIGRpc2FibGVkOiAhZHJhZnQuYm9keSB8fCBzdGF0ZS5zdGF0dXMgPT09IFwic3VibWl0dGluZ1wiLCBzdHlsZTogeyBmb250U2l6ZTogXCIwLjlyZW1cIiB9IH0sIHN0YXRlLnN0YXR1cyA9PT0gXCJkaXNhcm1lZFwiID9cbiAgICAgICAgICAgICAgICAgICAgXCJTdWJtaXRcIiA6XG4gICAgICAgICAgICAgICAgICAgIHN0YXRlLnN0YXR1cyA9PT0gXCJhcm1lZFwiID9cbiAgICAgICAgICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzdHJvbmdcIiwgbnVsbCwgXCJBcmUgeW91IHN1cmU/XCIpIDpcbiAgICAgICAgICAgICAgICAgICAgICAgIHN0YXRlLnN0YXR1cyA9PT0gXCJzdWJtaXR0aW5nXCIgP1xuICAgICAgICAgICAgICAgICAgICAgICAgICAgIFwiU3VibWl0dGluZy4uLlwiIDpcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpbXBvc3NpYmxlKHN0YXRlLnN0YXR1cykpLFxuICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJidXR0b25cIiwgeyBkaXNhYmxlZDogIWRyYWZ0LmJvZHksIG9uQ2xpY2s6IChldikgPT4ge1xuICAgICAgICAgICAgICAgICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgICAgICAgICAgICAgIHNldFN0YXRlKHN0YXRlID0+IHtcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4geyAuLi5zdGF0ZSwgZWRpdGluZzogIXN0YXRlLmVkaXRpbmcgfTtcbiAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICAgICAgICB9LCBzdHlsZTogeyBmb250U2l6ZTogXCIwLjlyZW1cIiB9IH0sIHN0YXRlLmVkaXRpbmcgPyBcIlByZXZpZXdcIiA6IFwiRWRpdFwiKSksXG4gICAgICAgIChzdGF0ZS5lZGl0aW5nIHx8IHN0YXRlLmVycm9yKSAmJlxuICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImRpdlwiLCB7IGNsYXNzTmFtZTogXCJmb290bm90ZXMgZm9vdG5vdGVzLWVuZC1vZi1ibG9ja1wiLCBzdHlsZToge1xuICAgICAgICAgICAgICAgICAgICBwYWRkaW5nOiBcIjAgMC4yNXJlbVwiLFxuICAgICAgICAgICAgICAgICAgICBib3JkZXJUb3A6IFwibm9uZVwiLFxuICAgICAgICAgICAgICAgIH0gfSxcbiAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwicFwiLCBudWxsLCBcIlByb3ZpZGluZyBhIG5hbWUgaXMgb3B0aW9uYWwuIFlvdSBjYW4gYWxzbyBwcm92aWRlIGFuIGVtYWlsIHRvIGdldCBub3RpZmljYXRpb25zIG9uIHJlcGxpZXMuIElmIHlvdSBkbyBwcm92aWRlIGFuIGVtYWlsLCBpdCB3b24ndCBiZSBwdWJsaWNseSB2aXNpYmxlLlwiKSxcbiAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwicFwiLCBudWxsLFxuICAgICAgICAgICAgICAgICAgICBcIkNvbW1lbnRzIGNhbm5vdCBiZSBlZGl0ZWQgb3IgZGVsZXRlZCBieSB5b3UgYWZ0ZXIgc3VibWlzc2lvbiwgXCIsXG4gICAgICAgICAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJhXCIsIHsgaHJlZjogXCJtYWlsdG86ZkBtYXp6by5saVwiIH0sIFwiZW1haWwgbWVcIiksXG4gICAgICAgICAgICAgICAgICAgIFwiIGlmIHlvdSBuZWVkIHRvIGRvIHNvLlwiKSxcbiAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwicFwiLCBudWxsLFxuICAgICAgICAgICAgICAgICAgICBcIlRoZSBjb21tZW50IHdpbGwgYmUgcmVuZGVyZWQgdXNpbmcgYSBsaW1pdGVkIFwiLFxuICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwiYVwiLCB7IGhyZWY6IFwiaHR0cHM6Ly9lbi53aWtpcGVkaWEub3JnL3dpa2kvTWFya2Rvd25cIiB9LCBcIk1hcmtkb3duXCIpLFxuICAgICAgICAgICAgICAgICAgICBcIi4gWW91IGNhbiBpbnB1dCBtYXRoIGJ5IHVzaW5nIFwiLFxuICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFwiY29kZVwiLCBudWxsLCBcIiRpbmxpbmUkXCIpLFxuICAgICAgICAgICAgICAgICAgICBcIiBvciBcIixcbiAgICAgICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImNvZGVcIiwgbnVsbCwgXCIkJGJsb2NrJCRcIiksXG4gICAgICAgICAgICAgICAgICAgIFwiIExhVGVYIHN5bnRheC5cIikpKTtcbn0pO1xuY29uc3QgQ29tbWVudHMgPSAocHJvcHMpID0+IHtcbiAgICBjb25zdCB7IHBvc3QgfSA9IHByb3BzO1xuICAgIGNvbnN0IFtjb21tZW50cywgc2V0Q29tbWVudHNdID0gUmVhY3QudXNlU3RhdGUoeyBsb2FkaW5nOiBmYWxzZSwgY29tbWVudHM6IFtdLCBmaXJzdExvYWRlZDogZmFsc2UgfSk7XG4gICAgY29uc3QgbG9hZENvbW1lbnRzID0gUmVhY3QudXNlQ2FsbGJhY2soKCkgPT4ge1xuICAgICAgICBzZXRDb21tZW50cygoc3RhdGUpID0+IHsgcmV0dXJuIHsgLi4uc3RhdGUsIGxvYWRpbmc6IHRydWUgfTsgfSk7XG4gICAgICAgIChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBjb21tZW50cyA9IGF3YWl0IGZldGNoQ29tbWVudHNEYXRhKHBvc3QpO1xuICAgICAgICAgICAgaWYgKGNvbW1lbnRzLm9rKSB7XG4gICAgICAgICAgICAgICAgc2V0Q29tbWVudHMoKHN0YXRlKSA9PiB7IHJldHVybiB7IC4uLnN0YXRlLCBsb2FkaW5nOiBmYWxzZSwgZmlyc3RMb2FkZWQ6IHRydWUsIGNvbW1lbnRzOiBjb21tZW50cy52YWx1ZSB9OyB9KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldENvbW1lbnRzKChzdGF0ZSkgPT4geyByZXR1cm4geyAuLi5zdGF0ZSwgZXJyb3I6IGNvbW1lbnRzLmVycm9yIH07IH0pO1xuICAgICAgICAgICAgfVxuICAgICAgICB9KSgpO1xuICAgIH0sIFtwb3N0LCBzZXRDb21tZW50c10pO1xuICAgIFJlYWN0LnVzZUVmZmVjdChsb2FkQ29tbWVudHMsIFtsb2FkQ29tbWVudHNdKTtcbiAgICBjb25zdCB0ZXh0YXJlYVJlZiA9IFJlYWN0LnVzZVJlZihudWxsKTtcbiAgICBjb25zdCBzY3JvbGxUb1RleHRhcmVhID0gUmVhY3QudXNlQ2FsbGJhY2soKCkgPT4ge1xuICAgICAgICBpZiAodGV4dGFyZWFSZWYuY3VycmVudCkge1xuICAgICAgICAgICAgdGV4dGFyZWFSZWYuY3VycmVudC5zY3JvbGxJbnRvVmlldygpO1xuICAgICAgICB9XG4gICAgfSwgW3RleHRhcmVhUmVmXSk7XG4gICAgcmV0dXJuIFJlYWN0LmNyZWF0ZUVsZW1lbnQoUmVhY3QuRnJhZ21lbnQsIG51bGwsXG4gICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJoclwiLCBudWxsKSxcbiAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcImgzXCIsIHsgc3R5bGU6IHtcbiAgICAgICAgICAgICAgICBmb250U3R5bGU6IFwiaXRhbGljXCIsXG4gICAgICAgICAgICAgICAgbWFyZ2luVG9wOiBcIjBcIixcbiAgICAgICAgICAgIH0gfSxcbiAgICAgICAgICAgIFwiQ29tbWVudHNcIixcbiAgICAgICAgICAgIGNvbW1lbnRzLmxvYWRpbmcgJiYgIWNvbW1lbnRzLmVycm9yICYmXG4gICAgICAgICAgICAgICAgUmVhY3QuY3JlYXRlRWxlbWVudChcInNwYW5cIiwgeyBzdHlsZTogeyBjb2xvcjogXCJyZ2JhKDAsMCwwLDAuNSlcIiB9IH0sXG4gICAgICAgICAgICAgICAgICAgIFwiIFwiLFxuICAgICAgICAgICAgICAgICAgICBjb21tZW50cy5maXJzdExvYWRlZCA/IFwiKHJlZnJlc2hpbmcuLi4pXCIgOiBcIihsb2FkaW5nLi4uKVwiKSksXG4gICAgICAgIGNvbW1lbnRzLmVycm9yID9cbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoXCJzcGFuXCIsIHsgc3R5bGU6IHsgY29sb3I6IFwicmdiYSgxOTYsIDQsIDQsIDEpXCIsIGZvbnRXZWlnaHQ6IFwiYm9sZFwiLCBmb250U2l6ZTogXCIxLjFlbVwiIH0gfSwgY29tbWVudHMuZXJyb3IpIDpcbiAgICAgICAgICAgIFJlYWN0LmNyZWF0ZUVsZW1lbnQoUmVhY3QuRnJhZ21lbnQsIG51bGwsXG4gICAgICAgICAgICAgICAgY29tbWVudHMuY29tbWVudHMubWFwKGNvbW1lbnQgPT4gUmVhY3QuY3JlYXRlRWxlbWVudChDb21tZW50LCB7IHBvc3Q6IHBvc3QsIHJlZnJlc2hDb21tZW50czogbG9hZENvbW1lbnRzLCBrZXk6IGNvbW1lbnQuaWQsIGluQ29tbWVudExpc3Q6IHRydWUsIGlzT3BlcmF0b3I6IHByb3BzLm9wZXJhdG9yLCBzY3JvbGxUb1RleHRhcmVhOiBzY3JvbGxUb1RleHRhcmVhLCAuLi5jb21tZW50IH0pKSxcbiAgICAgICAgICAgICAgICBjb21tZW50cy5maXJzdExvYWRlZCAmJlxuICAgICAgICAgICAgICAgICAgICBSZWFjdC5jcmVhdGVFbGVtZW50KFN1Ym1pdCwgeyByZWY6IHRleHRhcmVhUmVmLCByZWZyZXNoQ29tbWVudHM6IGxvYWRDb21tZW50cywgLi4ucHJvcHMgfSkpKTtcbn07XG5leHBvcnQgZnVuY3Rpb24gcnVuKGNvbnRhaW5lcikge1xuICAgIG1hcmtlZC5tYXJrZWQudXNlKG1hcmtlZFNtYXJ0eXBhbnRzKCkpO1xuICAgIGNvbnN0IG9wZXJhdG9yID0gbmV3IFVSTChkb2N1bWVudC5VUkwpLnNlYXJjaFBhcmFtcy5oYXMoXCJvcGVyYXRvclwiKTtcbiAgICBjb25zdCBwb3N0ID0gcGFyc2VQb3N0KCk7XG4gICAgY29uc3Qgcm9vdCA9IFJlYWN0RE9NLmNyZWF0ZVJvb3QoY29udGFpbmVyKTtcbiAgICByb290LnJlbmRlcihSZWFjdC5jcmVhdGVFbGVtZW50KENvbW1lbnRzLCB7IG9wZXJhdG9yOiBvcGVyYXRvciwgcG9zdDogcG9zdCB9KSk7XG59XG4iXSwibmFtZXMiOltdLCJzb3VyY2VSb290IjoiIn0=