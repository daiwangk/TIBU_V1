// Add the full approved Terms and date before publishing.
const draft = true;
/** @type {import('./clientContent.js').PolicyContent} */
const termsContent = {
  draft,
  lastUpdated: '', // YYYY-MM-DD
  sections: draft ? [] : [
    { heading: 'Website', paragraphs: ['Tibu is available at https://thetibu.in.'] },
  ],
};

export default termsContent;
