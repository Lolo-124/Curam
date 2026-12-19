/* Scripture Mastery: when a link points at a passage, open the dropdown that holds it. */
(() => {
  const openFor = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    const group = el && el.closest("details");
    if (group && !group.open) {
      group.open = true;
      el.scrollIntoView();
    }
  };
  openFor();
  addEventListener("hashchange", openFor);
})();
