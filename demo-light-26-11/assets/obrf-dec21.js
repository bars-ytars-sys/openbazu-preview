// Only the preview has these two native dialogs. No contacts or test leads are submitted.
(() => {
  for (const modal of document.querySelectorAll('dialog.ob21-dialog')) {
    const trigger = document.querySelector('[aria-controls="'+modal.id+'"]');
    if (!trigger) continue;
    trigger.addEventListener('click', () => {
      if (modal.open) return;
      modal.showModal();
      window.dispatchEvent(new CustomEvent('ob:preview-goal',{detail:{
        goal:modal.id==='ob21-guide'?'ob_guide_open':'ob_mesto_picker',demo:true
      }}));
    });
    modal.querySelector('.ob21-close').addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => {
      if(e.target!==modal) return;
      const r=modal.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) modal.close();
    });
    modal.addEventListener('close',()=>trigger.focus({preventScroll:true}));
  }
})();
