import { getCourse } from '../data/courseData.js'
import { programmeEntry } from '../data/programmes.js'
import { getCourseProgress } from './progress.js'
import { getCourseScores, getTopicBest } from './store.js'
import { TOPIC_PASS_PCT, courseStage, promotionStatus } from './campus.js'

/** A topic is finished when its lesson is done and, if it has past questions, its topic test is passed. */
export function topicState(courseCode, topic, progressTopic) {
  const lessonDone = !!progressTopic && progressTopic.state === 'done'
  const needsTest = (topic.questionCount || 0) > 0
  const best = needsTest ? getTopicBest(courseCode, topic.id) : null
  const testPassed = needsTest ? best !== null && best >= TOPIC_PASS_PCT : true
  return { lessonDone, needsTest, best, testPassed, passed: lessonDone && testPassed }
}

/** Everything the dashboard, course page and promotion page need to know about the student's standing. */
export function getCampusState(profile) {
  const scores = getCourseScores()
  const courses = (profile?.courses || []).map((code) => {
    const course = getCourse(code)
    const own = programmeEntry(profile?.programme, code)
    if (!course || !course.topics.length) return { code, title: own?.title, hasContent: false, topicsTotal: 0, topicsPassed: 0, examScore: null, stage: 'pending' }
    const progress = getCourseProgress(course)
    const topics = course.topics.map((t) => ({ id: t.id, ...topicState(code, t, progress.topics[t.id]) }))
    const topicsPassed = topics.filter((t) => t.passed).length
    const examScore = scores[code]?.best ? scores[code].best.score : null // the best attempt counts
    const c = {
      code,
      title: own?.title || course.title,
      creditUnits: own?.units ?? course.creditUnits,
      hasContent: true,
      topicsTotal: topics.length,
      topicsPassed,
      topics,
      examScore
    }
    return { ...c, stage: courseStage(c) }
  })
  const live = courses.filter((c) => c.hasContent)
  const totalTopics = live.reduce((n, c) => n + c.topicsTotal, 0)
  const passedTopics = live.reduce((n, c) => n + c.topicsPassed, 0)
  return {
    courses,
    totalTopics,
    passedTopics,
    doneFraction: totalTopics ? passedTopics / totalTopics : 0,
    promotion: promotionStatus(courses)
  }
}
