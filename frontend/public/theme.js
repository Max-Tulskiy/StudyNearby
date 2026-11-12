// Apply the saved theme before the first paint to avoid a flash.
try {
  var t = localStorage.getItem('postupay.theme')
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t
} catch {}
