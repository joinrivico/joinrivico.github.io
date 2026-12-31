/* Every question on the form. Change the words here.
   type: text, area (long answer), one (pick one), many (pick any) or check (a box to tick).
   Every question is required unless it says optional: true.
   If you add a question, add its id to COLUMNS in interest-sheet/Code.gs too, or the script turns the form away. */

const isEmail = t => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t);
const isPhone = t => /^[\d\s().+-]+$/.test(t) && t.replace(/\D/g, '').length >= 10 && t.replace(/\D/g, '').length <= 15;
const same = (a, b) => { const f = t => String(t || '').toLowerCase().replace(/[\s().+-]/g, '').replace(/^1(?=\d{10}$)/, ''); return f(a) === f(b); };
const TEEN = '13 to 17';

const START = { id: 'can_start', type: 'one', label: 'When could you start?', opts: ['Right away', 'In the next month or two', 'Later than that', "I'm not sure yet"] };
const MEET = { id: 'how_to_meet', type: 'one', label: 'How would you like to meet?', opts: ['Online', 'In person', 'Either works'] };
const contact = side => ({
  h: 'How do we reach you?', p: "We'll only use this to talk to you about RIVICO.",
  q: [
    { id: 'first_name', type: 'text', half: true, label: 'First name', attrs: 'autocomplete="given-name"', err: 'Type your first name.' },
    { id: 'last_name', type: 'text', half: true, label: 'Last name', attrs: 'autocomplete="family-name"', err: 'Type your last name.' },
    { id: 'email', type: 'text', label: 'Email', attrs: 'type="email" autocomplete="email" inputmode="email"', err: 'Type your email.', test: [isEmail, "That doesn't look like an email. Check it and try again."] },
    { id: 'phone', type: 'text', label: 'Phone number', attrs: 'type="tel" autocomplete="tel" inputmode="tel"', err: 'Type your phone number.', test: [isPhone, "That doesn't look like a full phone number. Include the area code."] },
    { id: 'contact_by', type: 'one', label: "What's the best way to contact you?", opts: ['Text', 'Email', 'Phone call'] },
    ...(side === 'business' ? [
      { id: 'parent_name', type: 'text', when: a => a.age === TEEN, label: "Parent or guardian's name", hint: "You're under 18, so we'll talk to them before your first call.", attrs: 'autocomplete="off"', err: "Type your parent or guardian's name." },
      { id: 'parent_contact', type: 'text', when: a => a.age === TEEN, label: "Parent or guardian's phone or email", attrs: 'autocomplete="off" autocapitalize="off"', err: 'Type a phone number or email for them.', test: [(t, a) => (isEmail(t) || isPhone(t)) && !same(t, a.email) && !same(t, a.phone), "Use your parent or guardian's own phone number or email, not yours."] }] : []),
    { id: 'heard_from', type: 'text', optional: true, label: 'How did you hear about us?' },
    { id: 'consent', type: 'check', label: 'RIVICO can contact me about this form.', err: 'Tick this box so we can get back to you.' },
  ],
});

const FORM = {
  business: [
    { h: 'Tell us about your business', p: "A side job counts. So does an idea you haven't opened yet.", q: [
      { id: 'age', type: 'one', label: 'How old are you?', opts: ['12 or younger', TEEN, '18 or older'] },
      { id: 'business_name', type: 'text', optional: true, label: 'Business name', attrs: 'autocomplete="organization"' },
      { id: 'about_business', type: 'area', label: 'What does your business do?', hint: 'What you sell or do, and who your customers are.', err: 'Tell us what your business does.' },
      { id: 'location', type: 'text', label: 'Where is it?', hint: 'City and state. If it’s only online, say that.', err: 'Type your city and state, or say it’s online.' },
      { id: 'link', type: 'text', optional: true, label: 'Website or social media', attrs: 'autocapitalize="off" autocomplete="url" inputmode="url"' }] },
    { h: 'Where are things now?', p: 'Any answer is fine.', q: [
      { id: 'how_long_open', type: 'one', label: 'How long have you been open?', opts: ['Not open yet', 'Less than a year', '1 to 3 years', 'More than 3 years'] },
      { id: 'team_size', type: 'one', label: 'How many people work there, counting you?', opts: ['Just me', '2 to 5', '6 to 20', 'More than 20'] }] },
    { h: 'What do you need help with?', p: '', q: [
      { id: 'help_with', type: 'many', label: 'Pick everything that fits', opts: ['Getting more customers', 'Social media', 'Prices and money', 'A website or selling online', 'Running things day to day', 'Planning what comes next', "I'm not sure yet"] },
      { id: 'biggest_problem', type: 'area', label: "What's the one problem you'd most like solved?", err: 'Tell us in a sentence or two.' }] },
    { h: 'Working with a student', p: 'Students do the work, and you decide what to use.', q: [
      { id: 'open_to_help', type: 'one', label: 'Are you open to help from a student consultant you get matched with?', opts: ['Yes', 'Maybe, I have questions first', 'Not right now'] },
      { id: 'can_share_info', type: 'one', label: 'Could you share the information a student would need?', hint: 'Things like your prices, rough sales numbers or what customers tell you. You don’t need to send anything now.', opts: ['Yes', 'Some of it', "I'm not sure yet", 'No'] },
      { id: 'time_per_week', type: 'one', label: 'How much time could you give a student each week?', hint: 'For calls and answering questions.', opts: ['Less than 1 hour', '1 to 2 hours', '3 hours or more'] },
      START, MEET,
      { id: 'anything_else', type: 'area', optional: true, label: 'Any questions or worries?' }] },
    contact('business'),
  ],
  student: [
    { h: 'Tell us about school', p: '', q: [
      { id: 'is_18', type: 'one', label: 'Are you 18 or older?', opts: ['Yes', 'No'] },
      { id: 'school', type: 'text', label: 'Where do you go to school?', err: 'Type the name of your school.' },
      { id: 'year', type: 'one', label: 'What year are you in?', opts: ['1st year', '2nd year', '3rd year', '4th year or more', 'Grad school'] },
      { id: 'major', type: 'text', optional: true, label: 'What are you studying?', hint: 'Undecided is fine.' },
      { id: 'city', type: 'text', label: 'What city do you live in?', hint: 'City and state. This helps if you want to meet in person.', err: 'Type your city and state.' }] },
    { h: 'What kind of consulting interests you?', p: "You don't need experience.", q: [
      { id: 'consulting_type', type: 'many', label: 'Pick everything that fits', opts: ['Marketing and social media', 'Business strategy', 'Money and pricing', 'Operations', 'Websites and technology', 'Hiring and teams', "I'm not sure yet"] },
      { id: 'why', type: 'area', label: 'Why do you want to try consulting?', err: 'Tell us in a sentence or two.' }] },
    { h: 'How would you help?', p: '', q: [
      { id: 'how_help', type: 'area', label: 'How do you think you could help a small business?', hint: 'Skills, classes, jobs or anything you’re good at.', err: 'Tell us in a sentence or two.' },
      { id: 'help_style', type: 'many', label: 'What do you want your help to look like?', hint: 'Pick everything that fits.', opts: ['Talking it through on calls', 'Research and a written plan', 'Making things, like a website or posts', 'Working alongside them each week'] },
      { id: 'experience', type: 'area', optional: true, label: "Anything you've worked on before?", hint: 'A class project, a club or a job.' }] },
    { h: 'Your time', p: 'A best guess is fine.', q: [
      { id: 'hours_per_week', type: 'one', label: 'How many hours a week could you give?', opts: ['1 to 2', '3 to 5', '6 to 10', 'More than 10'] },
      { id: 'project_length', type: 'one', label: 'How long a project would you like?', opts: ['1 to 3 weeks', 'About a month', 'A whole term', 'Any length'] },
      START, MEET] },
    { h: 'A certificate for your work', p: 'We’re thinking about giving students a certificate when they finish a project with a business.', q: [
      { id: 'certificate_fee', type: 'one', label: 'Would you pay a small one-time fee, $20 at most, to get one?', hint: 'We’re only asking. There’s nothing to pay now.', opts: ['Yes', 'Maybe, it depends on the price', 'No'] }] },
    contact('student'),
  ],
};

/* Answers that end the form early. Nothing they typed is sent. */
const STOPS = [
  { when: (side, a) => side === 'business' && a.age === '12 or younger', h: "Sorry, we can't sign you up yet", p: "You have to be 13 or older. We didn't save any of your answers.", lock: true },
  { when: (side, a) => side === 'student' && a.is_18 === 'No', h: "You can't sign up as a student yet", p: "Student consultants have to be 18 or older. We didn't save any of your answers. Come back when you turn 18." },
];
