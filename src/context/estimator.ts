export interface ContextTokenEstimator {
  estimate(content: string): number;
}

export class CharacterTokenEstimator implements ContextTokenEstimator {
  estimate(content: string): number {
    return this.estimateLength(content.length);
  }

  estimateLength(length: number): number {
    return Math.max(1, Math.ceil(length / 4));
  }
}
