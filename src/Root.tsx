import React from 'react';
import { CalculateMetadataFunction, Composition } from 'remotion';
import { StoryVideo, StoryProps } from './StoryVideo';
import { StorySchema } from './engine/schema';
import defaultStory from '../stories/pip-runaway-balloon/story.json';

const calculateMetadata: CalculateMetadataFunction<StoryProps> = ({ props }) => {
  const story = StorySchema.parse(props.story);
  const total = story.scenes.reduce((s, sc) => s + sc.duration, 0);
  const vertical = story.format === 'vertical';
  return {
    durationInFrames: Math.ceil(total * story.fps),
    fps: story.fps,
    width: vertical ? 1080 : 1920,
    height: vertical ? 1920 : 1080,
    props: { ...props, story },
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Story"
    component={StoryVideo}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={300}
    defaultProps={{ story: StorySchema.parse(defaultStory), audio: true } as StoryProps}
    calculateMetadata={calculateMetadata}
  />
);
