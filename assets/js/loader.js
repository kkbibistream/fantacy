// Local files lack a common origin for reading sprite pixels in a canvas.
// The ZIP supplies a self-contained copy of the four sprite sheets for this mode.
if (location.protocol === 'file:') {
  document.write('<script src="assets/js/local-sheets.js"><\/script>');
}
function imageSource(name) {
  if (name.startsWith('data:image/')) return name;
  return window.localSheets?.[name] || 'assets/images/' + name;
}
