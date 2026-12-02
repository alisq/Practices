import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

const practices = [
  {
    path: '/01',
    number: '01',
    title: 'Research Process Timeline',
    description: 'Place research prompts on a theory–practice map.',
  },
  {
    path: '/02',
    number: '02',
    title: 'Research Question Mettle Testing',
    description: 'Work through seven timed sections, one gate at a time.',
  },
  {
    path: '/03',
    number: '03',
    title: 'Artifact Annotation',
    description: 'Choose an artifact, then look closely and work through form and context.',
  },
  {
    path: '/04',
    number: '04',
    title: 'Text Analysis',
    description: 'Read an essay, a peer-reviewed paper, and a poem closely, then question, place, and rewrite them.',
  },
  {
    path: '/05',
    number: '05',
    title: 'Artifact Scavenger Hunt',
    description: 'Compile and Sequence your own archive of online content and metadata',
  },
  {
    path: '/06',
    number: '06',
    title: 'Speculative Interview',
    description: 'Plan an expert interview and user survey on a given topic.',
  },
  {
    path: '/07',
    number: '07',
    title: 'User Research Methods',
    description: 'map out a user experience',
  },
  {
    path: '/08',
    number: '08',
    title: 'Autosyllabus',
    description: 'Create a custom syllabus for your self-initiated skill.',
  },
  {
    path: '/09',
    number: '09',
    title: 'Research Process Timeline V2',
    description: 'Apply methods learned throughout this semester to a theory-practice map',
  },
];

function Home() {
  useEffect(() => {
    document.title = 'Practices';
  }, []);

  return (
    <main className="home-shell">
      <header className="home-header">
        <p className="home-kicker">Studio practices</p>
        <h1>Practices</h1>
      </header>
      <ul className="practice-list">
        {practices.map((practice) => (
          <li key={practice.path}>
            <Link to={practice.path}>
              <span className="practice-number">{practice.number}</span>
              <span className="practice-copy">
                <strong>{practice.title}</strong>
                {practice.description && <em>{practice.description}</em>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default Home;
