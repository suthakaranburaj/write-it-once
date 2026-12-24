import { messages } from '@/messages/messages';

/** A placeholder until your first real page is here. Remove messages.common.firstStep along with it. */
export default function StartPage() {
  return (
    <main style={{ margin: '25vh auto', maxWidth: '40rem', fontFamily: 'system-ui', textAlign: 'center' }}>
      <h1>{messages.common.projectName}</h1>
      <p>{messages.common.firstStep}</p>
    </main>
  );
}
