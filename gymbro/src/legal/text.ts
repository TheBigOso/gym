/**
 * GYM-247: the privacy policy and the terms of use, as plain-words text the app shows on its own screens
 * (src/legal/legal-screen.tsx, routes /privacy and /terms).
 *
 * DRAFT. Written by Claude on 2026-12-09 for Ryan and a lawyer to review. Nothing here is legal advice and nothing
 * here has been checked by a lawyer. Every open question is listed in docs/store/open-questions.md; the text below
 * only says what the app and the server are built to do today (see docs/store/data-inventory.md for where each
 * fact comes from).
 *
 * Placeholders: the app name, company, contact email, website and dates are not decided. They are written once
 * below, in square brackets, so the reviewed values can be put in one place. Search for "[" before release.
 *
 * Release gate: `legalDraft` must be false, and every placeholder filled, before a store or web release.
 * While it is true every legal screen shows the DRAFT banner.
 */

/** True until Ryan and a lawyer have signed off the text. Shows the DRAFT banner on every legal screen. */
export const legalDraft = true;

export const placeholders = {
  appName: '[App name]',
  company: '[Company name]',
  email: '[contact email]',
  website: '[website]',
  effective: '[effective date]',
  place: '[state or country of the governing law]',
} as const;

const { appName, company, email, website, effective, place } = placeholders;

export const draftBanner = 'For Ryan and a lawyer to review. Not in force. Placeholders are in square brackets.';

/** A part of a legal page: a heading and its paragraphs. A paragraph that starts with "- " is drawn as a bullet. */
export type LegalSection = { id: string; heading: string; body: string[] };

export type LegalDoc = {
  key: 'privacy' | 'terms';
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
};

export const privacyPolicy: LegalDoc = {
  key: 'privacy',
  title: 'Privacy policy',
  updated: `Last updated: ${effective}`,
  intro: `This policy explains, in plain words, what ${appName} keeps about you, why, who else handles it, and how to delete it. ${appName} is made by ${company}. Questions: ${email}.`,
  sections: [
    {
      id: 'short',
      heading: 'The short version',
      body: [
        '- We keep what you put in the app so it works on all your devices: your account, your workouts, your body weight, your photos and your coach chats.',
        '- Your progress photos are private. Only you see them, unless you choose to post a comparison to your friends.',
        '- Nothing is shared with friends until you turn it on. Leaderboards are opt in.',
        '- Ads on the Free plan are not personalized: they are not picked from your interests or what you do in the app.',
        '- We do not sell your personal data.',
        '- You can delete your account and everything in it from Profile, at any time.',
      ],
    },
    {
      id: 'account',
      heading: 'Your account',
      body: [
        'What we keep: your email address and your password. Our sign-in service stores your password in a scrambled (hashed) form; we never see it. If you sign in with Apple, Google or Facebook, that company tells us your email address and an account number. We never get your password for those accounts.',
        'Your profile: your profile name and #tag number (others see this), your first and last name and phone number (private, optional), your year of birth (optional), your height (optional), your time zone, and a profile picture if you add one.',
        'You also tick a box to say you are 13 or older. We do not check ID.',
        'Why: to sign you in, to show your name to friends and on leaderboards you join, and to count your day in your own time zone.',
      ],
    },
    {
      id: 'workouts',
      heading: 'Your workouts',
      body: [
        'What we keep: the exercises you pick, your sets, reps and weights, when you did them, your saved workouts, your favorite exercises and muscle groups, and your workout settings (goal, style, units).',
        'Why: to log your training, show your stats and records, fill in last time\'s numbers, and suggest what comes next.',
        'Logging works without a signal. Your sets are kept on your device until they reach our servers.',
      ],
    },
    {
      id: 'body-weight',
      heading: 'Your body weight',
      body: [
        'What we keep: each body weight you log, with its date.',
        'Why: to draw your trend chart, to work out strength for your body weight, and, only if you join a leaderboard, to place you in a weight class.',
        'Body weight is private. Friends and leaderboards never see the number itself.',
      ],
    },
    {
      id: 'photos',
      heading: 'Your progress photos',
      body: [
        'What we keep: the photos you add, the pose you pick (front, side, back or flexed), the date, and the body weight you add to a photo, if any.',
        'Why: so your photo timeline is on every device you sign in on, and so you can compare two photos side by side.',
        'Your photos are private. Only you can see them. A photo is shown to friends only when you post a comparison yourself, one pose at a time, and the posting switch turns off again after each post.',
        'Photo comparison by an AI service: the app asks your permission first. The service for this is not chosen yet; we will only use one that does not keep the photos after the comparison and does not use them to train its AI. This part will be updated with the service\'s name before the feature is turned on.',
      ],
    },
    {
      id: 'coach',
      heading: 'Your AI coach messages',
      body: [
        'What we keep: what you write to the AI coach and what the coach answers, and how many messages you sent today (Pro has 30 a day).',
        'Why: so you can scroll back through your chat, and so the coach can suggest exercises, sets and reps from your own logs.',
        'To answer you, your message and the parts of your training it needs (for example your recent workouts and settings) are sent from our servers to our AI provider, Anthropic, which makes the Claude model. The app itself never talks to the AI provider directly.',
        'The coach is not a doctor or a physical therapist. If you mention pain, it tells you to stop and see a professional.',
      ],
    },
    {
      id: 'social',
      heading: 'Friends, comments and leaderboards',
      body: [
        '- Friends: your friend list, friend requests and anyone you block. What friends see is up to you, and every sharing switch starts off.',
        '- Finding friends from your contacts: your contacts are scrambled (hashed) on your phone before anything is matched, and your contact list is not uploaded. Facebook friends are used only if you connect Facebook.',
        '- Comments on exercises are open: every user can see them, with your profile name and #tag.',
        '- Suggestions ("Something wrong with this exercise?") are private: only the app team sees them.',
        '- Videos: YouTube links you add to an exercise are shown to other users. Videos play from YouTube.',
        '- Leaderboards are opt in. If you join, others see your profile name and #tag, your lifts on that board, and your weight class and age group if you gave the numbers they need.',
        '- Big jumps (more than 20 lb over your previous best) are held from leaderboards until the app team reviews them.',
      ],
    },
    {
      id: 'purchases',
      heading: 'Pro and purchases',
      body: [
        'You buy Pro through the App Store or Google Play. Our subscription service, RevenueCat, tells us which plan you have, when it renews or ends, and the purchase events the store sends. We never see your card or bank details.',
        'Why: to turn Pro features on and off, and to remind you before your Pro ends.',
      ],
    },
    {
      id: 'ads',
      heading: 'Ads on the Free plan',
      body: [
        'On phones, the Free plan shows ads from Google AdMob, set to non-personalized ads. That means the ads are not chosen from your interests, your history or what you do in this app.',
        'Even with non-personalized ads, Google\'s ad software on your phone collects some device information to show ads, count them and stop fraud. Google says this includes your IP address (which can show your general area), how you interact with ads, diagnostic information, and device identifiers. Google\'s own privacy policy covers what Google does with it.',
        'We keep a note of the day you last saw the daily ad, so it is shown at most once a day. Pro has no ads.',
      ],
    },
    {
      id: 'other',
      heading: 'Notifications, email and technical data',
      body: [
        '- Notifications: if you allow them, we keep your device\'s notification address (a push token) to send you the notices you turned on.',
        '- Email: sign-in links and password reset emails are sent through our email service, Resend.',
        '- Technical data: our servers keep short technical logs to keep the service running and safe. What these logs hold and how long they are kept will be written here before launch.',
      ],
    },
    {
      id: 'sharing',
      heading: 'Who handles your data for us',
      body: [
        'We use these companies to run the app. They handle your data only to provide their service to us:',
        '- Supabase: our database, sign-in and file storage (United States).',
        '- Fly.io: our app server (United States).',
        '- Anthropic: the AI coach.',
        '- RevenueCat: Pro subscriptions.',
        '- Apple and Google: app stores, purchases, and sign-in if you use them.',
        '- Facebook (Meta): sign-in and friend finding, only if you use them.',
        '- Google AdMob: ads on the Free plan.',
        '- Resend: email.',
        'We do not sell your personal data. We share it with others only if the law requires it, to protect people\'s safety, or as part of a sale of the business, and then this policy still applies.',
      ],
    },
    {
      id: 'keep',
      heading: 'How long we keep it',
      body: [
        'We keep your data while you have an account. You can delete single items (a photo, a workout, a message) or your whole account at any time.',
        'When you delete your account, your data is removed from our database and file storage at once. Copies in our backups are removed when those backups expire. How long backups last, and any record we must keep by law (for example for tax), will be written here before launch.',
      ],
    },
    {
      id: 'delete',
      heading: 'Delete your account',
      body: [
        'In the app: Profile, then Delete account. The app asks twice. Then it removes your account, your workouts, stats, body weight, photos, coach messages, friends, posts and settings, frees your profile name and #tag, and signs you out on every device.',
        'Deleting your account does not cancel a Pro subscription. Cancel it first in the App Store or Google Play.',
        `Without the app: see ${website}/delete-account.html, or email ${email} from the email address on your account.`,
      ],
    },
    {
      id: 'choices',
      heading: 'Your choices and rights',
      body: [
        '- See and change your details in Profile at any time.',
        '- Turn sharing with friends, friend finding and leaderboards on or off in Profile.',
        '- Turn notifications off in Profile or in your phone\'s settings.',
        `- Ask us for a copy of your data, or ask any other question about your data: ${email}.`,
        'Depending on where you live, the law may give you more rights over your data. Email us and we will help.',
      ],
    },
    {
      id: 'age',
      heading: 'Age',
      body: [
        `${appName} is for people 13 and older. If we learn that someone under 13 has an account, we delete it. If you think a child under 13 is using ${appName}, email ${email}.`,
      ],
    },
    {
      id: 'security',
      heading: 'Keeping it safe',
      body: [
        'Data travels between the app and our servers over encrypted connections (HTTPS). Our database only lets each person read their own private rows. No system is perfectly safe, so use a strong password and keep it to yourself.',
      ],
    },
    {
      id: 'changes',
      heading: 'Changes and contact',
      body: [
        `If we change this policy, we update the date at the top and tell you in the app before a big change takes effect. Questions or requests: ${email}.`,
      ],
    },
  ],
};

export const termsOfUse: LegalDoc = {
  key: 'terms',
  title: 'Terms of use',
  updated: `Last updated: ${effective}`,
  intro: `These terms are the deal between you and ${company} when you use ${appName}. By creating an account or using the app, you agree to them. Please also read the privacy policy.`,
  sections: [
    {
      id: 'who',
      heading: 'Who can use the app',
      body: [
        `You must be 13 or older to use ${appName}. If you are under 18, a parent or guardian should read these terms with you.`,
        'One account per person. Keep your password to yourself. You are responsible for what happens on your account.',
      ],
    },
    {
      id: 'health',
      heading: 'Not medical advice',
      body: [
        `${appName} shows exercises, animations, sets and reps, and an AI coach for general fitness information. It is not medical advice and it does not replace a doctor, physical therapist or trainer.`,
        'Talk to a doctor before you start a new exercise program, especially if you have a health condition or an injury. Stop if you feel pain, dizziness or shortness of breath, and get help.',
        'You choose the weights and how you train. Train within your limits and use a spotter where it makes sense.',
      ],
    },
    {
      id: 'plans',
      heading: 'Free and Pro',
      body: [
        '- Free: every muscle group and exercise with its 3D model, logging sets, reps and weight, and adding workouts. Free has ads.',
        '- Pro: everything in Free with no ads, plus stats, leaderboards, progress photo compare, the AI coach (30 messages a day), choosing your #tag number, and a profile picture.',
        '- Price: Pro is 10 US dollars a month or 100 US dollars a year. The store shows the price in your currency before you pay.',
        '- Pro renews automatically until you cancel. Cancel any time in the App Store or Google Play. You keep Pro until the end of the period you paid for.',
        '- Payments and refunds are handled by the store you bought from, under its rules.',
        '- If you go back to Free, your data stays. Pro features lock until you buy Pro again.',
        'We may change what is in Free or Pro, or the price. We will tell you before a price change affects you.',
      ],
    },
    {
      id: 'content',
      heading: 'What you post',
      body: [
        'Comments, posts, photo comparisons you share, suggestions and video links are your content. You keep ownership of it. You let us store it, and show it to the people you choose (or to everyone, for comments and video links), so the app can work.',
        'Do not post anything that is illegal, hateful, harassing, sexual, violent, spam, or someone else\'s private information or work.',
        'You can report a comment. The app team reviews reports and may remove content or close accounts that break these terms.',
      ],
    },
    {
      id: 'fair',
      heading: 'Fair play on leaderboards',
      body: [
        'Log what you really lifted. A lift more than 20 lb over your previous best is held from leaderboards until it is reviewed. We may remove results or take people off leaderboards for cheating.',
      ],
    },
    {
      id: 'coach',
      heading: 'The AI coach',
      body: [
        'The AI coach can be wrong. Check its suggestions against how you feel and what a professional tells you. It only suggests exercises from the app\'s library.',
      ],
    },
    {
      id: 'ours',
      heading: 'Our app and animations',
      body: [
        `The app, its 3D exercise animations, pictures and text belong to ${company}. You may use them inside the app for your own training. Do not copy, resell, scrape or reverse engineer them.`,
      ],
    },
    {
      id: 'ending',
      heading: 'Ending your account',
      body: [
        'You can delete your account at any time in Profile. We may suspend or close an account that breaks these terms, or to protect other people or the service.',
      ],
    },
    {
      id: 'limits',
      heading: 'Warranty and liability',
      body: [
        'This part is to be written by the lawyer. It will say what we promise about the app being available and correct, and the limits of our liability, as far as the law allows.',
      ],
    },
    {
      id: 'changes',
      heading: 'Changes, law and contact',
      body: [
        'If we change these terms, we update the date at the top and tell you in the app before a big change takes effect.',
        `These terms are governed by the law of ${place}.`,
        `Questions: ${email}.`,
      ],
    },
  ],
};

export function legalDoc(key: 'privacy' | 'terms'): LegalDoc {
  return key === 'privacy' ? privacyPolicy : termsOfUse;
}
