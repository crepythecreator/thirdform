import { Link } from 'react-router-dom'
import { articles } from '../articles'
import { Arrow } from '../components/Interface'
import { storyPath } from './content'

type Story = typeof articles[number]
export function StoryLink({ story }: { story: Story }) {
  const number = String(articles.indexOf(story) + 1).padStart(3, '0')
  return (
    <Link className="journal-story" to={storyPath(story.slug)} state={{ sharedStory: story.slug }} data-route-focus={`story:${story.slug}`}>
      <div className="journal-story-photo" aria-hidden="true">
        <img src={story.photo.thumbnail ?? story.photo.src} alt="" loading="lazy" decoding="async" data-route-image={`story:${story.slug}`} />
      </div>
      <div className="journal-story-copy">
        <p className="micro">STORY / {number} · {story.minutes} мин</p>
        <h3>{story.title}</h3>
        <p>{story.description}</p>
      </div>
      <Arrow direction="diagonal" />
    </Link>
  )
}
