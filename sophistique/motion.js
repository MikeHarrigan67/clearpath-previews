// Wraps each word of [data-m="words"] so the statement lights up as it scrolls through.
(function(){
  document.querySelectorAll('[data-m="words"]').forEach(function(el){
    var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), nodes=[], n;
    while((n=walker.nextNode()))nodes.push(n);
    var words=[];
    nodes.forEach(function(t){
      var frag=document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach(function(part){
        if(!part)return;
        if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return}
        var s=document.createElement('span');s.className='w';s.textContent=part;frag.appendChild(s);words.push(s);
      });
      t.parentNode.replaceChild(frag,t);
    });
    var N=words.length;
    words.forEach(function(w,i){
      var a=10+i/N*45, b=a+45/N+4;
      w.style.setProperty('--a','cover '+a.toFixed(1)+'%');w.style.setProperty('--b','cover '+b.toFixed(1)+'%');
    });
  });
})();
