(function(){var D=__DICT__,P=__PAT__.map(function(p){return[new RegExp('^'+p[0].replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'(.*?)').replace(/#/g,'([-0-9 .:+/%,]*)')+'$'),p[1]]});
function T(s){if(!s||!/[A-Za-z]/.test(s))return s;var m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),k=m[2].replace(/\s+/g,' '),u=Object.prototype.hasOwnProperty.call(D,k)?D[k]:null;
if(u===null&&k.length<200)for(var i=0;i<P.length;i++){var r=P[i][0].exec(k);if(r){var n=1;u=P[i][1].replace(/[*#]/g,function(){var c=r[n++]||'';return Object.prototype.hasOwnProperty.call(D,c)?D[c]:c});break}}
return u===null?s:m[1]+u+m[3]}
function N(n){var q=n.nodeType==1?n:n.parentNode;if(q&&q.closest&&q.closest('[data-noua]'))return;if(n.nodeType==3){var p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/i.test(p.nodeName))return;var t=T(n.data);if(t!==n.data){if(/^OPTION$/i.test(p.nodeName)&&!p.hasAttribute('value'))p.setAttribute('value',p.text);n.data=t}return}
if(n.nodeType!=1)return;['title','placeholder','aria-label'].forEach(function(a){var v=n.getAttribute(a);if(v){var t=T(v);if(t!==v)n.setAttribute(a,t)}});
if(/^INPUT$/i.test(n.nodeName)&&/^(submit|button)$/i.test(n.type)&&!n.name){var v=T(n.value);if(v!==n.value)n.value=v}
if(!/^(SCRIPT|STYLE|TEXTAREA)$/i.test(n.nodeName))for(var c=n.firstChild;c;c=c.nextSibling)N(c)}
document.documentElement.lang='uk';document.title=T(document.title);N(document.body);
new MutationObserver(function(l){l.forEach(function(m){if(m.type=='childList')m.addedNodes.forEach(N);else N(m.target)})}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','placeholder']});
document.querySelectorAll('input[name^=wifissid]').forEach(function(i){i.autocapitalize='none';i.setAttribute('autocorrect','off');i.spellcheck=false});
document.querySelectorAll('input[name^=wifipass]').forEach(function(i){var l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.onchange=function(){i.type=c.checked?'text':'password'};l.style.display='block';l.append(c,' показати пароль');i.after(l)});
['confirm','alert'].forEach(function(f){var o=window[f];window[f]=function(s){return o.call(window,T(String(s)))}});
var X=CanvasRenderingContext2D.prototype,F=X.fillText;X.fillText=function(s){arguments[0]=T(String(s));return F.apply(this,arguments)};
})();
