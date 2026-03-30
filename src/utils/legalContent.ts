import { SUPPORT_EMAIL } from '../constants';

export const generateLegalContent = (type: 'privacy' | 'terms' | 'disclaimer' | 'contact', companyName: string, primaryLink: string, niche?: string) => {
  const businessType = niche ? niche.toLowerCase() : 'our products and services';
  
  switch (type) {
    case 'privacy':
      return `
# Privacy Policy

This Privacy Policy describes how your personal information is collected, used, and shared when you visit or make a purchase from ${companyName} (the "Site"), which provides ${businessType}.

## Personal Information We Collect
When you visit the Site, we automatically collect certain information about your device, including information about your web browser, IP address, time zone, and some of the cookies that are installed on your device. Additionally, as you browse the Site, we collect information about the individual web pages or products that you view, what websites or search terms referred you to the Site, and information about how you interact with the Site. We refer to this automatically-collected information as “Device Information.”

When you make a purchase or attempt to make a purchase through the Site, we collect certain information from you, including your name, billing address, shipping address, payment information, email address, and phone number. We refer to this information as “Order Information.”

## How Do We Use Your Personal Information?
We use the Order Information that we collect generally to fulfill any orders placed through the Site (including processing your payment information, arranging for shipping, and providing you with invoices and/or order confirmations). Additionally, we use this Order Information to:

* Communicate with you;
* Screen our orders for potential risk or fraud; and
* When in line with the preferences you have shared with us, provide you with information or advertising relating to our ${businessType}.

We use the Device Information that we collect to help us screen for potential risk and fraud (in particular, your IP address), and more generally to improve and optimize our Site (for example, by generating analytics about how our customers browse and interact with the Site, and to assess the success of our marketing and advertising campaigns).

## Sharing Your Personal Information
We share your Personal Information with third parties to help us use your Personal Information, as described above. We may also share your Personal Information to comply with applicable laws and regulations, to respond to a subpoena, search warrant or other lawful request for information we receive, or to otherwise protect our rights.

## Data Retention
When you place an order through the Site, we will maintain your Order Information for our records unless and until you ask us to delete this information.

## Your Rights
If you are a European resident, you have the right to access personal information we hold about you and to ask that your personal information be corrected, updated, or deleted. If you would like to exercise this right, please contact us through the contact information below.

## Changes
We may update this privacy policy from time to time in order to reflect, for example, changes to our practices or for other operational, legal or regulatory reasons.

## Contact Us
For more information about our privacy practices, if you have questions, or if you would like to make a complaint, please contact us by e-mail at ${SUPPORT_EMAIL}.
      `;
    case 'terms':
      return `
# Terms & Conditions

Please read these Terms and Conditions ("Terms", "Terms and Conditions") carefully before using the ${companyName} website (the "Service") operated by ${companyName} ("us", "we", or "our"). Your access to and use of the Service is conditioned on your acceptance of and compliance with these Terms.

## Accounts
When you create an account with us, you must provide information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service.

## Refund Policy
We offer a 14-day money-back guarantee for all new subscriptions. If you are not satisfied with our Service, you may request a full refund within 14 days of your initial purchase. After 14 days, all sales are final and no refunds will be issued. To request a refund, please contact us at ${SUPPORT_EMAIL}.

## Subscription & Cancellation
Our Service is billed on a subscription basis. You will be billed in advance on a recurring and periodic basis (monthly or annually). You may cancel your subscription at any time through your account settings or by contacting our support team. Upon cancellation, you will continue to have access to the Service until the end of your current billing period.

## Intellectual Property
The Service and its original content, features, and functionality are and will remain the exclusive property of ${companyName} and its licensors. The Service is protected by copyright, trademark, and other laws of both the United States and foreign countries. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of ${companyName}.

## Links To Other Web Sites
Our Service may contain links to third-party web sites or services that are not owned or controlled by ${companyName}. We have no control over, and assumes no responsibility for, the content, privacy policies, or practices of any third party web sites or services. You further acknowledge and agree that ${companyName} shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with use of or reliance on any such content, goods or services available on or through any such web sites or services.

## Termination
We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the Service will immediately cease.

## Limitation Of Liability
In no event shall ${companyName}, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from (i) your access to or use of or inability to access or use the Service; (ii) any conduct or content of any third party on the Service; (iii) any content obtained from the Service; and (iv) unauthorized access, use or alteration of your transmissions or content, whether based on warranty, contract, tort (including negligence) or any other legal theory, whether or not we have been informed of the possibility of such damage, and even if a remedy set forth herein is found to have failed of its essential purpose.

## Changes to Terms
We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion. By continuing to access or use our Service after those revisions become effective, you agree to be bound by the revised terms.
      `;
    case 'disclaimer':
      return `
# Earnings and Legal Disclaimer

The information contained on this website and the resources available for download through this website are for educational and informational purposes only, specifically related to ${businessType}.

## No Guaranteed Income
**Rizzosai makes no guarantees regarding the amount of income you will earn using our platform.** The success of any affiliate marketing business depends on many factors, including but not limited to your individual effort, skill, market conditions, and the quality of the products you promote. Any examples of income or success mentioned on this website are for illustrative purposes only and do not represent a guarantee of future results.

## Individual Results May Vary
Every business venture involves risk. You acknowledge that your ultimate success or failure will be the result of your own efforts, your particular situation, and innumerable other circumstances beyond the control and/or knowledge of Rizzosai.

## Not Professional Advice
The information contained on this Website and the resources available for download through this website is not intended as, and shall not be understood or construed as, professional advice. While the employees and/or owners of the Company are professionals and the information provided on this Website relates to issues within the Company’s area of professionalism, the information contained on this Website is not a substitute for advice from a professional who is aware of the facts and circumstances of your individual situation.

## Affiliate Links
This website may contain affiliate links to products or services related to ${businessType}. We may receive a commission for purchases made through these links. However, this does not impact our reviews and comparisons. We try our best to keep things fair and balanced, in order to help you make the best choice for you.

If you wish to purchase any of the products or services mentioned, please use our primary link: [Get Started Here](${primaryLink})
      `;
    case 'contact':
      return `
# Contact Us

We would love to hear from you! Whether you have a question about our ${businessType}, pricing, need a quote, or anything else, our team is ready to answer all your questions.

## Get in Touch
You can reach out to us using the following methods:

* **Email:** ${SUPPORT_EMAIL}
* **Website:** ${companyName}

## Business Hours
Our support team is available during the following hours:
* Monday - Friday: 9:00 AM - 6:00 PM
* Saturday - Sunday: Closed

We strive to respond to all inquiries within 24-48 business hours.

## Ready to Start?
If you're ready to take the next step, you can reach out or book directly using our primary link:
[Click here to get started](${primaryLink})
      `;
    default:
      return '';
  }
};
