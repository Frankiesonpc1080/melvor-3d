export function saveHealth(game) {
  const notice = document.createElement('button');
  notice.type = 'button';
  notice.className = 'btn';
  notice.hidden = true;
  notice.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:3001;width:min(94vw,450px);white-space:normal;padding:12px;background:#722d24;color:#fff2cc;border:2px solid #eab960';
  notice.onclick = () => {
    document.getElementById('btn-settings').click();
    const tools = document.querySelector('.save-tools');
    if (tools) {
      tools.open = true;
      tools.scrollIntoView({block:'center'});
    }
  };
  document.body.appendChild(notice);
  game.on('save_status', ({kind,message}) => {
    const text = message || 'Save game';
    document.getElementById('btn-save-now').title = text;
    game.saveMessage = text;
    const status = document.getElementById('save-message');
    if (status) status.textContent = text;
    notice.hidden = kind === 'saved' || kind === 'logout';
    notice.style.display = notice.hidden ? 'none' : 'block';
    notice.textContent = text + ' · Open save tools';
  });
}
