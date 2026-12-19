-- Sample contact messages for the admin Inbox, for the local database only:
--
--   npx wrangler d1 execute DB --env local --local --file=scripts/seed-inbox.sql
--
-- Run the migrations first (npm run db:migrate:local). Every id starts with
-- "demo-", and running it again replaces them. Times are
-- counted back from now, so the inbox always looks recent. To take them out:
--
--   npx wrangler d1 execute DB --env local --local --command "DELETE FROM messages WHERE id LIKE 'demo-%'"
--
-- The names and companies are made up; the emails use example.com.

DELETE FROM messages WHERE id LIKE 'demo-%';

INSERT INTO messages (id, name, email, topic, message, created_at, read_at, archived) VALUES
-- Unread
('demo-01', 'Priya Raman', 'priya.raman@example.com', 'Partnership',
 'Hi UTC team, I lead developer relations at Brightline Labs, a Dubai cloud start-up. We would love to run a hands-on workshop on deploying serverless apps for your members this spring. Could we set up a short call next week to talk dates and what your members would find most useful?',
 (strftime('%s', 'now') - 25 * 60) * 1000, NULL, 0),
('demo-02', 'Omar Haddad', 'omar.haddad@example.com', 'Sponsorship',
 'Good afternoon. Northwind Systems is planning its university outreach for next semester and your hackathon came up as a great fit. What sponsorship tiers do you offer, and is there a prospectus you can share? We could also provide mentors on the day.',
 (strftime('%s', 'now') - 3 * 3600) * 1000, NULL, 0),
('demo-03', 'Sara Al Mansoori', 'sara.mansoori@example.com', 'Event idea',
 'I am a second-year computer engineering student. Would the club be interested in a beginner-friendly Capture the Flag night? I have run a few small ones in my old school and can help put the challenges together.',
 (strftime('%s', 'now') - 9 * 3600) * 1000, NULL, 0),
('demo-04', 'Daniel Okafor', 'daniel.okafor@example.com', 'Something else',
 'Hello, I attended the Vibe Coding workshop last week and could not find the slides afterwards. Are they posted anywhere? Thanks for a brilliant session.',
 (strftime('%s', 'now') - 26 * 3600) * 1000, NULL, 0),
('demo-05', 'Lina Petrova', 'lina.petrova@example.com', 'Partnership',
 'We run a coding bootcamp in Dubai Knowledge Park and are looking for student clubs to co-host a monthly tech talk series. Our instructors would present, your members would pick the topics. Happy to share more details.',
 (strftime('%s', 'now') - 2 * 86400) * 1000, NULL, 0),

-- Read
('demo-06', 'Ahmed Siddiqui', 'ahmed.siddiqui@example.com', 'Event idea',
 'Idea for next term: a "ship it in a weekend" build sprint where small teams launch a real project by Sunday evening, with a demo session at the end. I would be glad to help organise.',
 (strftime('%s', 'now') - 3 * 86400) * 1000, (strftime('%s', 'now') - 3 * 86400 + 4 * 3600) * 1000, 0),
('demo-07', 'Grace Mendes', 'grace.mendes@example.com', 'Sponsorship',
 'Following up on our chat at the career fair. Our team can cover pizza and prizes for your next hackathon. Who should I send the paperwork to?',
 (strftime('%s', 'now') - 4 * 86400) * 1000, (strftime('%s', 'now') - 4 * 86400 + 2 * 3600) * 1000, 0),
('demo-08', 'Yusuf Karim', 'yusuf.karim@example.com', 'Something else',
 'How do I join the club? I transferred this semester and missed the welcome week sign-ups.',
 (strftime('%s', 'now') - 5 * 86400) * 1000, (strftime('%s', 'now') - 5 * 86400 + 3600) * 1000, 0),
('demo-09', 'Hannah Lee', 'hannah.lee@example.com', 'Partnership',
 'I teach the AI and Society elective and would like to invite a few of your members to a panel discussion with my students in March. Would anyone on the board be interested?',
 (strftime('%s', 'now') - 7 * 86400) * 1000, (strftime('%s', 'now') - 6 * 86400) * 1000, 0),
('demo-10', 'Rohan Mehta', 'rohan.mehta@example.com', 'Event idea',
 'Could the club host a mock technical interview evening before internship season? Seniors could interview juniors and give feedback.',
 (strftime('%s', 'now') - 10 * 86400) * 1000, (strftime('%s', 'now') - 9 * 86400) * 1000, 0),

-- Archived
('demo-11', 'Fatima Noor', 'fatima.noor@example.com', 'Sponsorship',
 'Thanks for having us at the Innovation Hackathon. We have sent the prize vouchers to the winners directly. Looking forward to next year.',
 (strftime('%s', 'now') - 21 * 86400) * 1000, (strftime('%s', 'now') - 20 * 86400) * 1000, 1),
('demo-12', 'Marco Bianchi', 'marco.bianchi@example.com', 'Something else',
 'Just wanted to say the new website looks great. The events page especially.',
 (strftime('%s', 'now') - 30 * 86400) * 1000, (strftime('%s', 'now') - 29 * 86400) * 1000, 1);

-- Deleted (in the Inbox's Deleted view, where they can be restored)
INSERT INTO messages (id, name, email, topic, message, created_at, read_at, archived, deleted_at) VALUES
('demo-13', 'Kevin Brooks', 'kevin.brooks@example.com', 'Something else',
 'Do you sell club hoodies? I saw someone wearing one at the hackathon.',
 (strftime('%s', 'now') - 6 * 86400) * 1000, (strftime('%s', 'now') - 6 * 86400) * 1000, 0, (strftime('%s', 'now') - 2 * 86400) * 1000),
('demo-14', 'Aisha Rahman', 'aisha.rahman@example.com', 'Partnership',
 'Sent this twice by mistake, please ignore the other one. We would love to talk about a joint workshop.',
 (strftime('%s', 'now') - 8 * 86400) * 1000, (strftime('%s', 'now') - 8 * 86400) * 1000, 0, (strftime('%s', 'now') - 7 * 86400) * 1000);
