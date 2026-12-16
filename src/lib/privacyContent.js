// Add the remaining approved sections and date before publishing.
const draft = true;
/** @type {import('./clientContent.js').PolicyContent} */
const privacyContent = {
  draft,
  lastUpdated: '', // YYYY-MM-DD
  // Keep the pending copy out of the shipped bundle while the policy is a draft.
  sections: draft ? [] : [
    {
      heading: '10. Retention and account deletion',
      paragraphs: [
        "This section applies to Tibu accounts on https://thetibu.in.",
        "Customers can request deletion of their accounts directly through the account-deletion option provided in Tibu. If a user cannot access that option or needs help, they may contact hey.tibu@gmail.com.",
        "Account deletion may result in the removal or deactivation of account information and associated content, subject to technical limits and information that must or may lawfully be retained for security, fraud prevention, dispute handling or legal compliance. Where information is retained, we will limit its use to the relevant purpose.",
        "When we retain a complaint or review after account deletion, we take reasonable steps to remove details that identify the deleted user.",
        "We keep personal information for as long as reasonably necessary for the purposes described in this Policy, including account operation, platform security, handling complaints, resolving disputes and meeting legal obligations. Sellers may contact Tibu to request account or listing closure, correction or deletion. Some public listing information may remain temporarily while a request is processed.",
      ],
    },
  ],
};

export default privacyContent;
