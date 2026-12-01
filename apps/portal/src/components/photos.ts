import cricketBall from "../assets/photos/cricket-ball.webp";
import cricketBatsman from "../assets/photos/cricket-batsman.webp";
import floodlights from "../assets/photos/floodlights.webp";
import futsalBall from "../assets/photos/futsal-ball.webp";
import futsalGoal from "../assets/photos/futsal-goal.webp";
import futsalMatch from "../assets/photos/futsal-match.webp";
import gymFloor from "../assets/photos/gym-floor.webp";
import gymLift from "../assets/photos/gym-lift.webp";
import pitchNight from "../assets/photos/pitch-night.webp";
import poolBalls from "../assets/photos/pool-balls.webp";
import poolPlayer from "../assets/photos/pool-player.webp";
import stadiumNight from "../assets/photos/stadium-night.webp";
import tableTennisPaddle from "../assets/photos/table-tennis-paddle.webp";
import tableTennis from "../assets/photos/table-tennis.webp";
import type { Offer } from "./sportLook";

/**
 * Free Unsplash photos (Unsplash License) shown toned in cobalt behind bands and tiles.
 * A venue's own photos always win over these where they exist.
 */
export const PHOTOS = {
  stadiumNight,
  floodlights,
  pitchNight,
  futsalMatch,
  futsalGoal,
  cricketBatsman,
  cricketBall,
  poolPlayer,
  gymFloor,
};

/** Each offer's main picture, then a second one so neighbouring bands don't repeat. */
export const OFFER_PHOTOS: Record<Offer, readonly [string, string]> = {
  FUTSAL_COURT: [futsalBall, futsalMatch],
  TABLE_TENNIS_TABLE: [tableTennis, tableTennisPaddle],
  POOL_TABLE: [poolBalls, poolPlayer],
  GYM: [gymLift, gymFloor],
};
