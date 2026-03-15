export const generateLegalContent = (type: 'privacy' | 'terms' | 'disclaimer' | 'contact', companyName: string, affiliateLink: string) => {
  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  
  switch (type) {
    case 'privacy':
      return `
# Privacy Policy

This Privacy Policy describes how your personal information is collected, used, and shared when you visit, create an account, or make a purchase from ${companyName} (the "Site").

## Personal Information We Collect
When you visit the Site, we automatically collect certain information about your device, including information about your web browser, IP address, time zone, and some of the cookies that are installed on your device. Additionally, as you browse the Site, we collect information about the individual web pages or products that you view, what websites or search terms referred you to the Site, and information about how you interact with the Site. We refer to this automatically-collected information as “Device Information.”

When you create an account or make a purchase, we collect certain information from you, including your name, email address, and payment information. We refer to this information as “Order Information.” When we talk about “Personal Information” in this Privacy Policy, we are talking both about Device Information and Order Information.

## How Do We Use Your Personal Information?
We use the Order Information that we collect generally to fulfill any orders placed through the Site (including processing your payment information and providing you with an account). Additionally, we use this Order Information to:

* Communicate with you;
* Screen our orders for potential risk or fraud; and
* When in line with the preferences you have shared with us, provide you with information or advertising relating to our products or services.

We use the Device Information that we collect to help us screen for potential risk and fraud (in particular, your IP address), and more generally to improve and optimize our Site (for example, by generating analytics about how our customers browse and interact with the Site, and to assess the success of our marketing and advertising campaigns).

## Affiliate Program Data
If you join our affiliate program, we collect information necessary to manage your affiliate account. This includes your username, payout information (e.g., email address for your payment provider), and performance data such as clicks, referrals, and commissions earned. We use this data to accurately track your performance, calculate and process your commission payouts, and communicate with you about the affiliate program.

## Payment Processing
We use third-party payment processors (such as Stripe and PayPal) to handle all payment transactions. We do not collect or store your full payment card details on our servers. When you make a payment, your payment information is provided directly to our third-party payment processors whose use of your personal information is governed by their own Privacy Policy. These payment processors adhere to the standards set by PCI-DSS as managed by the PCI Security Standards Council, which is a joint effort of brands like Visa, Mastercard, American Express and Discover.

## Sharing Your Personal Information
We share your Personal Information with third parties to help us use your Personal Information, as described above. For example, we use Google Cloud and Firebase for authentication, database services, and hosting. We also use Stripe and PayPal to process payments—you can read more about how they use your Personal Information at their respective websites.

Finally, we may also share your Personal Information to comply with applicable laws and regulations, to respond to a subpoena, search warrant or other lawful request for information we receive, or to otherwise protect our rights.

## Data Retention
When you place an order through the Site, we will maintain your Order Information for our records unless and until you ask us to delete this information. You can request deletion of your account and associated data by contacting us.

## Your Rights and Compliance
We are committed to complying with applicable privacy laws. If you are a European resident, you have the right under the General Data Protection Regulation (GDPR) to access personal information we hold about you and to ask that your personal information be corrected, updated, or deleted. If you are an Australian resident, you have similar rights under the Australian Privacy Principles (APPs) contained within the Privacy Act 1988. If you would like to exercise any of these rights, please contact us through the contact information below.

Our practices are designed to comply with the Australian Privacy Act 1988 and its Australian Privacy Principles (APPs), ensuring your data is handled with care and transparency.

## Changes
We may update this privacy policy from time to time in order to reflect, for example, changes to our practices or for other operational, legal or regulatory reasons. We will notify you of any changes by posting the new Privacy Policy on this page.

## Contact Us
For more information about our privacy practices, if you have questions, or if you would like to make a complaint, please contact us by e-mail at admin@rizzoai.com.

Built for the modern web.
      `;
    case 'terms':
      return `
# Terms & Conditions

Please read these Terms and Conditions ("Terms", "Terms and Conditions") carefully before using the ${companyName} website (the "Service") operated by ${companyName} ("us", "we", or "our"). Your access to and use of the Service is conditioned on your acceptance of and compliance with these Terms. These Terms apply to all visitors, users, and others who access or use the Service.

## Accounts
When you create an account with us, you must provide information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service. You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password, whether your password is with our Service or a third-party service. You agree not to disclose your password to any third party. You must notify us immediately upon becoming aware of any breach of security or unauthorized use of your account.

## Subscription, Billing and Cancellation
Our Service is offered on a recurring monthly subscription basis. To begin service, a new customer selects a plan and pays for their first month. This payment immediately activates your service and initiates your monthly billing cycle. After your initial payment, your payment method will be automatically charged on a recurring monthly basis for the plan you selected. You can cancel your subscription at any time through your account dashboard. A cancellation will stop all future charges immediately. No partial refunds are provided for the month of cancellation, but your service will remain active until the end of the current monthly billing period.

## Affiliate Program
Our affiliate program allows you to earn commissions by referring new customers to our Service. All affiliates start at a 70% recurring commission rate for every payment made by their referrals. Upon reaching 10 active referrals, this commission rate is automatically and permanently increased to 75%. All earned commissions are calculated and paid out automatically to your registered payout provider.

## Refund Policy
Domain registration fees are non-refundable as they are registered instantly with ICANN and cannot be reversed. However, you have complete control over your recurring monthly hosting plan. You can cancel your subscription at any time through your account dashboard to stop all future payments. Your service will remain active until the end of the current paid billing period.

## AI Tools and Content
The Service includes access to various AI-powered tools for content generation ("AI Tools"). The output generated by these tools is for your use, but we make no warranties regarding its accuracy, uniqueness, or fitness for a particular purpose. You are responsible for the final use of any content generated by the AI Tools and must ensure it complies with all applicable laws and regulations, including copyright and trademark law. We do not claim ownership of the content you generate, but you grant us a license to use it for the purpose of providing and improving the Service.

## Intellectual Property
The Service and its original content (excluding content generated by users), features, and functionality are and will remain the exclusive property of ${companyName} and its licensors. The Service is protected by copyright, trademark, and other laws of both Australia and foreign countries. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of ${companyName}.

## Links To Other Web Sites
Our Service may contain links to third-party web sites or services that are not owned or controlled by ${companyName}. We have no control over, and assumes no responsibility for, the content, privacy policies, or practices of any third party web sites or services. You further acknowledge and agree that ${companyName} shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with use of or reliance on any such content, goods or services available on or through any such web sites or services.

## Termination
We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the Service will immediately cease. If you wish to terminate your account, you may simply discontinue using the Service.

## Limitation Of Liability
In no event shall ${companyName}, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from (i) your access to or use of or inability to access or use the Service; (ii) any conduct or content of any third party on the Service; (iii) any content obtained from the Service; and (iv) unauthorized access, use or alteration of your transmissions or content, whether based on warranty, contract, tort (including negligence) or any other legal theory, whether or not we have been informed of the possibility of such damage, and even if a remedy set forth herein is found to have failed of its essential purpose.

## Governing Law
These Terms shall be governed and construed in accordance with the laws of Australia, without regard to its conflict of law provisions. Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights. If any provision of these Terms is held to be invalid or unenforceable by a court, the remaining provisions of these Terms will remain in effect.

## Changes to Terms
We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion. By continuing to access or use our Service after those revisions become effective, you agree to be bound by the revised terms.

Built for the modern web.
      `;
    case 'disclaimer':
      return `
# Earnings and Legal Disclaimer

The information contained on this website and the resources available for download through this website are for educational and informational purposes only.

## Not Professional Advice
The information contained on this Website and the resources available for download through this website is not intended as, and shall not be understood or construed as, professional advice. While the employees and/or owners of the Company are professionals and the information provided on this Website relates to issues within the Company’s area of professionalism, the information contained on this Website is not a substitute for advice from a professional who is aware of the facts and circumstances of your individual situation.

## No Guarantees
You agree that the Company has not made any guarantees about the results of taking any action, whether recommended on this Website or not. The Company provides educational and informational resources that are intended to help users of this website succeed in their online business and otherwise. You nevertheless recognize that your ultimate success or failure will be the result of your own efforts, your particular situation, and innumerable other circumstances beyond the control and/or knowledge of the Company.

You also recognize that prior results do not guarantee a similar outcome. Thus, the results obtained by others - whether clients or customers of the Company or otherwise - applying the principles set out in this Website are no guarantee that you or any other person or entity will be able to obtain similar results.

## Affiliate Links
This website may contain affiliate links to products or services. We may receive a commission for purchases made through these links. However, this does not impact our reviews and comparisons. We try our best to keep things fair and balanced, in order to help you make the best choice for you.

If you wish to purchase any of the products or services mentioned, please use our affiliate link: [Get Started Here](${affiliateLink})
      `;
    case 'contact':
      return `
# Contact Us

We would love to hear from you! Whether you have a question about our services, pricing, need a demo, or anything else, our team is ready to answer all your questions.

## Get in Touch
You can reach out to us using the following methods:

* **Email:** admin@rizzoai.com
* **Website:** ${companyName}

## Business Hours
Our support team is available during the following hours:
* Monday - Friday: 9:00 AM - 6:00 PM (EST)
* Saturday - Sunday: Closed

We strive to respond to all inquiries within 24-48 business hours.

## Ready to Start?
If you're ready to take the next step, you can sign up immediately using our partner link:
[Click here to get started](${affiliateLink})
      `;
    default:
      return '';
  }
};
