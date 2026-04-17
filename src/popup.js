document.getElementById('pick').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return alert('No active tab found');
  
  // 确保注入脚本后再发送 start_pick
  try {
    const injection = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['dist/content-script.js']
    });
  } catch (err) {
    if (String(err).includes('already')) {
        // ignore
    } else {
        console.warn('Script execution warning:', err);
    }
  }

  chrome.tabs.sendMessage(tab.id, { action: 'start_pick' }, (resp) => {
    if (chrome.runtime.lastError) {
      alert('Could not start picker. Please refresh the page and try again.\n' + chrome.runtime.lastError.message);
    } else {
      window.close();
    }
  });
});

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('export').addEventListener('click', async () => {
        const selector = document.getElementById('selector').value.trim();
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab || !tab.id) return alert('No active tab found');
        
        // 尝试注入脚本（如果尚未注入），并发送消息
        try {
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['dist/content-script.js']
            });
        } catch (err) {
             console.warn('Script injection skipped or failed (maybe already injected):', err);
        }

        // 发送消息
        chrome.tabs.sendMessage(tab.id, { action: 'export', selector }, (resp) => {
            if (chrome.runtime.lastError) {
                alert('Failed to send: ' + chrome.runtime.lastError.message + '\nPlease refresh the page and try again.');
            } else if (resp && resp.status === 'injected') {
                window.close();
            }
        });
    });
});
