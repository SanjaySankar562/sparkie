import { Link } from 'react-router';
import { Card, SectionTitle } from '@/components/ui/primitives';

// Fill in before a public launch: where people can ask about or delete their data.
const CONTACT_EMAIL = '';
const UPDATED = '27 December 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-2 p-5 text-sm leading-relaxed text-muted [&_strong]:text-fg">
      <SectionTitle className="text-fg">{title}</SectionTitle>
      {children}
    </Card>
  );
}

export default function PrivacyPage() {
  return (
    <div className="w-full max-w-3xl space-y-4 px-4 pt-5 md:px-8 md:pt-8">
      <div>
        <title>Privacy · Sparkie</title>
        <h1 className="text-3xl font-bold md:text-4xl">Privacy</h1>
        <p className="mt-1 text-sm text-subtle">Last updated {UPDATED}</p>
      </div>

      <Section title="The short version">
        <ul className="list-disc space-y-1 pl-5">
          <li>Sparkie works without an account. What you save stays in this browser.</li>
          <li>No ads, no analytics, no tracking cookies.</li>
          <li>Some features send what you type to another company: chat messages to Google Gemini, restaurant searches to Google, and voice input to your browser’s speech service. Each section below says what goes where.</li>
          <li>Some features may be switched off on this server. When one is off, nothing is sent to that service.</li>
        </ul>
      </Section>

      <Section title="Saved on your device">
        <p>
          Your favourites, lists (pantry, shopping list, watchlist, saved restaurants), pick history, preferences, foods you never want (which can include allergies or
          diet), filters and settings are kept in this browser’s storage. Your delivery area is saved only if you turn on “Remember my delivery area”.
        </p>
        <p>
          You can download all of it as a file, or erase it, under <Link to="/you?tab=settings" className="text-accent underline">You → Settings → Your data</Link>.
          The app’s own files are also kept on the device so it works offline.
        </p>
      </Section>

      <Section title="If you sign in">
        <p>
          Signing in is optional and syncs your data between devices. We use Supabase for this. To sign in you give an email address, and Supabase emails you a
          sign-in link. Your saved data (the list above) is then stored in Supabase so your other devices can download it. Only your account can read it.
        </p>
        <p>
          <strong>Delete my account</strong> in Settings removes your account, your email address and your synced data at once. If the button says{' '}
          <strong>Delete my cloud data</strong> instead, this server can only remove the synced data: your email address stays in the sign-in system until you ask us to
          remove it (see Contact).
        </p>
      </Section>

      <Section title="The chat helper">
        <p>
          When you use the chat, your messages and a list of Sparkie’s dish names (on the Watch page, the titles on your Watch wheel) go through our server to <strong>Google Gemini</strong>, which writes the reply. Sparkie
          doesn’t store your chats; they disappear when you close the app.
        </p>
        <p>
          While Sparkie uses Gemini’s free plan, Google may keep chats and use them to improve its products, which can include people at Google reading them. Don’t put
          personal details in the chat.
        </p>
      </Section>

      <Section title="Voice input">
        <p>
          The microphone buttons in Search and in the chat use your browser’s own speech recognition. Your browser asks your permission first. In Chrome the recording
          goes to <strong>Google</strong>, and in Safari to <strong>Apple</strong>, to be turned into text; Sparkie never receives the audio, only the words, which it
          treats like typed text. Browsers without speech recognition (such as Firefox) don’t show the button.
        </p>
      </Section>

      <Section title="Restaurant search and your location">
        <p>
          When you search for restaurants, the dish and the area you typed go through our server to <strong>Google Places</strong>. If you tap the location button, your
          browser asks your permission first. Your approximate position is then sent with searches during that visit only, and is never saved.
        </p>
      </Section>

      <Section title="Photos, posters, recipes and film data">
        <p>
          Dish photos load straight from <strong>Wikipedia and Wikimedia Commons</strong>, photos of TheMealDB recipes from <strong>TheMealDB</strong>, and film posters from <strong>TMDB</strong>. As with any image on the web, those
          services see your IP address when your browser fetches them. Film searches, including the words you type in Search, go through our server to TMDB and don’t include anything about you. When Sparkie’s own dishes don’t match what you search for (in Search or the chat), the words go the same way to <strong>TheMealDB</strong> to look for more recipes. When you filter Cook by a cuisine TheMealDB also has, such as Italian, the cuisine goes that way too.
        </p>
      </Section>

      <Section title="Our server">
        <p>
          To stop abuse, the server keeps a count of requests per IP address in memory for up to an hour. It doesn’t write them to disk. The company that hosts the
          server may keep standard access logs (IP address, time, page requested).
        </p>
      </Section>

      <Section title="Links to other apps">
        <p>
          Buttons that open Swiggy, Zomato, Google Maps, a streaming service, or a TheMealDB recipe’s video or original site take you to their site or app. Their privacy policies apply there.
        </p>
      </Section>

      <Section title="Children">
        <p>Sign-in is meant for people aged 18 and over.</p>
      </Section>

      <Section title="Changes and contact">
        <p>If this page changes, the date at the top changes too.</p>
        <p>
          {CONTACT_EMAIL ? (
            <>
              To ask about your data, or to have your sign-in email deleted, write to{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent underline">
                {CONTACT_EMAIL}
              </a>
              .
            </>
          ) : (
            'The owner of this site hasn’t added contact details yet.'
          )}
        </p>
      </Section>
    </div>
  );
}
