// Preview only. Tilda's live catalogue is bound to the production domain.
(() => {
  const local = new URL('../store/', document.currentScript.src);
  function source(url) {
    const {hostname, pathname, searchParams} = new URL(url, location.href);
    if (hostname !== 'store.tildaapi.com' || searchParams.get('storepartuid') !== '583737525251') return;
    if (pathname === '/api/getfilters/') return new URL('filters.json', local);
    if (['/api/getproductslist/', '/api/getrelevantproducts/'].includes(pathname)) return new URL('list-all.json', local);
  }
  function select(url, data) {
    const {pathname, searchParams: q} = new URL(url, location.href);
    if (!data.products) return data;
    const page = new URL(location.href);
    page.hash = '';
    let products = data.products;
    const project = id;
    for (const p of products) {
      page.searchParams.set('project',p.uid);
      p.url = page.href;
    }
    if (pathname === '/api/getrelevantproducts/') {
      const current = products.find(p => p.uid == q.get('productuid'));
      const other = products.filter(p => p !== current).sort((a,b) =>
        Number(b.partuids === current?.partuids) - Number(a.partuids === current?.partuids));
      return {partuid:data.partuid, relevants:other.slice(0,Number(q.get('quantity')) || 4)};
    }
    for (const [key,value] of q) {
      if (key.startsWith('filters[storepartuid]')) {
        const part = data.parts.find(p => p.title === value);
        if (part) products = products.filter(p => JSON.parse(p.partuids).includes(part.uid));
      }
      if (/search|query/i.test(key)) products = products.filter(p => (p.title+' '+p.descr).toLowerCase().includes(value.toLowerCase()));
      const field = key.match(/^sort\[(price|title|created|sort|uid|date)\]$/)?.[1];
      if (field) products.sort((a,b) => (value === 'desc' ? -1 : 1) *
        (field === 'title' ? a.title.localeCompare(b.title,'ru') : Number(a[field] ?? a.sort) - Number(b[field] ?? b.sort)));
    }
    if (project && !q.has('filters[storepartuid][0]') && products.some(p=>String(p.uid)===project)) products.sort((a,b)=>Number(b.uid==project)-Number(a.uid==project));
    const size = +q.get('size') || 6, slice = +q.get('slice') || 1;
    const result = {...data,total:products.length,slice,products:products.slice((slice-1)*size,slice*size)};
    if (slice*size < products.length) result.nextslice = slice+1;
    return result;
  }
  const id = new URL(location.href).searchParams.get('project');
  // The three featured houses are already on the first catalogue page.
  // Open the existing Tilda popup without navigating and rebuilding the store.
  function openProduct(uid) {
    let tries = 0;
    function openWhenReady() {
      if (document.querySelector('.t-popup_show') || ++tries > 50) return;
      const title = document.querySelector('.js-store-grid-cont .js-product[data-product-uid="'+uid+'"] .js-store-prod-name');
      if (title && title.getClientRects().length) title.click();
      if (!document.querySelector('.t-popup_show')) setTimeout(openWhenReady, 550);
    }
    openWhenReady();
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a.ob-house');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const uid = new URL(link.href).searchParams.get('project');
    if (!/^\d+$/.test(uid) || !document.querySelector('.js-store-grid-cont .js-product[data-product-uid="'+uid+'"]')) return;
    event.preventDefault();
    openProduct(uid);
  });
  if (id && /^\d+$/.test(id)) {
    const clean = new URL(location.href);
    clean.searchParams.delete('project');
    history.replaceState(null,'',clean);
    document.addEventListener('DOMContentLoaded',()=>openProduct(id),{once:true});
  }
  // Delegate to the page's read-only transport. Leave forms and transactions blocked.
  const fetchPreview = window.fetch;
  window.fetch = function(input, init) {
    const url = input?.url || input;
    const file = (init?.method || input?.method || 'GET') === 'GET' && source(url);
    return fetchPreview(file || input, init);
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method,url,...rest) {
    const file = method === 'GET' && source(url);
    if (file && file.pathname.endsWith('list-all.json')) {
      this.addEventListener('readystatechange',function replace(){
        if (this.readyState !== 4) return;
        this.removeEventListener('readystatechange', replace, true);
        if (this.status !== 200) return;
        const json = this.responseType === 'json';
        const result = select(url,json ? this.response : JSON.parse(this.responseText));
        const text = JSON.stringify(result);
        Object.defineProperties(this,{
          responseText:{configurable:true,value:text},
          response:{configurable:true,value:json ? result : text}
        });
      },true);
    }
    return open.call(this,method,file?.href || url,...rest);
  };
})();
