<section class="cta" id="inquire" aria-labelledby="request-title">
  <div class="container">
    <h2 id="request-title">Check my date</h2>
    <p class="request-intro">I’ll check my calendar and email you within two days.</p>
    <div class="inquiry-form-wrap">
      <form id="date-request" data-page="PAGE_KEY" method="post" hidden>
        <fieldset>
          <legend class="visually-off">Wedding inquiry</legend>
          <label>Your name<input name="person" autocomplete="name" required maxlength="100"></label>
          <label>Email<input type="email" name="reply" autocomplete="email" autocapitalize="none" spellcheck="false" required maxlength="254" pattern=".+@.+[.].+" title="Enter a complete email address"></label>
          <div><label>Wedding date<input type="date" name="day_of" required></label>
            <label class="flexible"><input type="checkbox" name="flexible"> Date still flexible</label>
          </div>
          <label>Venue or city <span>(optional)</span><input name="place" maxlength="150" autocomplete="off"></label>
          <label hidden aria-hidden="true">Leave empty<input name="company" tabindex="-1" autocomplete="off"></label>
        </fieldset>
        <button class="btn" type="submit">Ask Luke about availability</button>
      </form>
      <p id="request-status" tabindex="-1" role="status" aria-live="polite"></p>
      <p class="email-option">Prefer email? <a href="mailto:luke@takeonevisuals.com?subject=Wedding%20availability&amp;body=Hi%20Luke!%0D%0A%0D%0AWe%27re%20getting%20married%20on%20%5Bdate%5D%20at%20%5Bvenue%5D%20and%20would%20love%20to%20know%20if%20you%27re%20available!">luke@takeonevisuals.com</a></p>
    </div>
    <details class="package-details">
      <summary>What’s included in each package?</summary>
      <p><b>Full day · $2,000</b>Up to 10 hours, your full ceremony and vows, and a highlight film with your vows.</p>
      <p><b>Ceremony &amp; reception · $1,400</b>Up to 5 hours, your full ceremony and vows, and a highlight film set to music.</p>
      <p><b>Ceremony only · $1,000</b>Up to 2 hours and your full, uncut ceremony with vows.</p>
    </details>
  </div>
</section>
