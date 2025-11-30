
export const learningService = {
  getLearnings: async (): Promise<any[]> => {
    console.log('Fetching learnings from knowledge base...');
    await new Promise(res => setTimeout(res, 500));
    const mockLearnings = [
        { id: '1', content: 'Use Tailwind CSS for responsive design.', createdAt: new Date().toISOString() },
        { id: '2', content: 'Vanilla JS can be used for interactivity.', createdAt: new Date(Date.now() - 3600000).toISOString() },
    ];
    return mockLearnings;
  },
  saveLearning: async (content: string): Promise<void> => {
    console.log(`Saving new learning: "${content}"`);
    await new Promise(res => setTimeout(res, 500));
  },
  updateLearning: async (id: string, content: string): Promise<void> => {
    console.log(`Updating learning ${id} with: "${content}"`);
    await new Promise(res => setTimeout(res, 500));
  },
  deleteLearning: async (id: string): Promise<void> => {
    console.log(`Deleting learning ${id}`);
    await new Promise(res => setTimeout(res, 500));
  },
};
