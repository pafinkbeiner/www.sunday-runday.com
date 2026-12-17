// Loads the Spreadshop only after the visitor clicks "Shop laden", so no
// request goes to Spreadshirt before that (see datenschutz.html, point "Shop").
(() => {
  const button = document.getElementById('shop-load');
  const consent = document.getElementById('shop-consent');
  const shop = document.getElementById('myShop');
  if (!button || !consent || !shop) return;

  button.addEventListener('click', () => {
    button.disabled = true;

    // Configuration as provided by Spreadshop; it must exist before the client script runs.
    window.spread_shop_config = {
      shopName: 'sunday-runday',
      locale: 'de_DE',
      prefix: 'https://sunday-runday.myspreadshop.de',
      baseId: 'myShop'
    };

    const script = document.createElement('script');
    script.src = 'https://sunday-runday.myspreadshop.de/shopfiles/shopclient/shopclient.nocache.js';
    script.addEventListener('error', () => {
      button.disabled = false;
      shop.hidden = true;
      consent.hidden = false;
    });
    document.body.appendChild(script);

    consent.hidden = true;
    shop.hidden = false;
    shop.focus({ preventScroll: true });
  });
})();
