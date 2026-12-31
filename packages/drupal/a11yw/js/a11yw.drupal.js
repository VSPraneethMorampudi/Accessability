/**
 * Starts the widget once per page with the module's configuration (drupalSettings.a11yw).
 * drupalSettings is emitted by Drupal as a JSON data block, not executable inline script.
 */
((Drupal, drupalSettings, once) => {
  Drupal.behaviors.a11yw = {
    attach(context) {
      if (!once('a11yw', 'html', context).length) return;
      if (!window.A11yWidget) return;
      window.A11yWidget.init(drupalSettings.a11yw || {}, {
        scriptSrc: document.querySelector('script[src*="a11yw.js"]')?.src,
      });
    },
  };
})(Drupal, drupalSettings, once);
