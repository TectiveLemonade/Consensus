const express = require('express');
const router = express.Router();

// GET /api/decisions/categories - Get available decision categories
router.get('/categories', (req, res) => {
  const categories = [
    {
      id: 'restaurant',
      name: 'Restaurants',
      icon: 'restaurant',
      description: 'Find the perfect place to dine together',
      filters: [
        { id: 'cuisine', name: 'Cuisine Type', type: 'multiselect', options: ['Italian', 'Mexican', 'Chinese', 'American', 'Japanese', 'Indian', 'Thai'] },
        { id: 'priceLevel', name: 'Price Range', type: 'range', min: 1, max: 4, labels: ['$', '$$', '$$$', '$$$$'] },
        { id: 'maxDistance', name: 'Max Distance (miles)', type: 'slider', min: 0.5, max: 10, step: 0.5 },
        { id: 'minRating', name: 'Min Rating', type: 'slider', min: 3.0, max: 5.0, step: 0.1 },
        { id: 'features', name: 'Features', type: 'multiselect', options: ['Outdoor Seating', 'Takeout', 'Delivery', 'Vegetarian Options', 'Parking'] }
      ]
    },
    {
      id: 'movie',
      name: 'Movies',
      icon: 'movie',
      description: 'Choose your next movie night adventure',
      filters: [
        { id: 'genres', name: 'Genres', type: 'multiselect', options: ['Action', 'Comedy', 'Drama', 'Horror', 'Romance', 'Sci-Fi', 'Thriller'] },
        { id: 'rating', name: 'Rating', type: 'multiselect', options: ['G', 'PG', 'PG-13', 'R'] },
        { id: 'maxDuration', name: 'Max Duration (minutes)', type: 'slider', min: 90, max: 180, step: 15 },
        { id: 'minImdbRating', name: 'Min IMDB Rating', type: 'slider', min: 5.0, max: 9.0, step: 0.1 },
        { id: 'showtime', name: 'Preferred Showtime', type: 'select', options: ['Matinee', 'Evening', 'Late Night'] }
      ]
    },
    {
      id: 'activity',
      name: 'Activities',
      icon: 'local_activity',
      description: 'Discover fun activities to do together',
      filters: [
        { id: 'categories', name: 'Activity Type', type: 'multiselect', options: ['Indoor', 'Outdoor', 'Sports', 'Arts', 'Entertainment', 'Adventure'] },
        { id: 'priceRange', name: 'Price Range', type: 'select', options: ['Free', '$', '$$', '$$$'] },
        { id: 'duration', name: 'Duration', type: 'select', options: ['< 1 hour', '1-2 hours', '2-4 hours', '4+ hours'] },
        { id: 'minRating', name: 'Min Rating', type: 'slider', min: 3.0, max: 5.0, step: 0.1 },
        { id: 'weather', name: 'Weather Dependent', type: 'select', options: ['Indoor Only', 'Outdoor Only', 'Either'] }
      ]
    }
  ];

  res.json(categories);
});

// GET /api/decisions/mock-options/:category - Get mock options for testing
router.get('/mock-options/:category', (req, res) => {
  const { category } = req.params;
  
  const mockData = {
    restaurant: [
      {
        id: 'rest_1',
        name: 'The Cozy Corner',
        cuisine: 'American',
        rating: 4.5,
        priceLevel: 2,
        distance: 0.8,
        imageUrl: 'https://picsum.photos/400/300?random=1',
        description: 'Warm, family-friendly restaurant'
      },
      {
        id: 'rest_2',
        name: 'Sakura Sushi',
        cuisine: 'Japanese',
        rating: 4.7,
        priceLevel: 3,
        distance: 1.2,
        imageUrl: 'https://picsum.photos/400/300?random=2',
        description: 'Fresh sushi and traditional dishes'
      }
    ],
    movie: [
      {
        id: 'movie_1',
        title: 'The Adventure Begins',
        genre: 'Action',
        rating: 'PG-13',
        duration: 125,
        imdbRating: 7.8,
        imageUrl: 'https://picsum.photos/300/450?random=21',
        showtimes: ['2:00 PM', '5:30 PM', '8:45 PM']
      }
    ],
    activity: [
      {
        id: 'activity_1',
        name: 'Escape Room Challenge',
        category: 'Entertainment',
        duration: 60,
        priceRange: '$$',
        rating: 4.5,
        imageUrl: 'https://picsum.photos/400/300?random=31'
      }
    ]
  };

  const options = mockData[category] || [];
  res.json(options);
});

// POST /api/decisions/calculate-consensus - Calculate consensus from decision data
router.post('/calculate-consensus', (req, res) => {
  try {
    const { decisions, options } = req.body;
    
    if (!decisions || !options) {
      return res.status(400).json({ error: 'Missing decisions or options data' });
    }

    // Simple consensus calculation
    const scoring = { love: 3, like: 2, skip: 0, dislike: -1 };
    const results = {};

    Object.entries(decisions).forEach(([optionId, votes]) => {
      const totalScore = votes.reduce((sum, vote) => sum + (scoring[vote.decision] || 0), 0);
      const averageScore = votes.length > 0 ? totalScore / votes.length : 0;
      const positiveVotes = votes.filter(v => ['love', 'like'].includes(v.decision)).length;
      const negativeVotes = votes.filter(v => v.decision === 'dislike').length;
      
      results[optionId] = {
        totalScore,
        averageScore,
        positiveVotes,
        negativeVotes,
        totalVotes: votes.length,
        consensusScore: averageScore
      };
    });

    // Sort by consensus score
    const rankedResults = Object.entries(results)
      .sort(([,a], [,b]) => b.consensusScore - a.consensusScore)
      .map(([optionId, scores]) => ({ optionId, ...scores }));

    res.json({
      topChoices: rankedResults.slice(0, 3),
      allResults: rankedResults,
      recommendedChoice: rankedResults[0]?.optionId || null,
      consensusLevel: rankedResults[0]?.consensusScore >= 1.5 ? 'high' : 'moderate',
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Error calculating consensus:', error);
    res.status(500).json({ error: 'Failed to calculate consensus' });
  }
});

// GET /api/decisions/history/:groupId - Get decision history for a group
router.get('/history/:groupId', (req, res) => {
  const { groupId } = req.params;
  
  // Mock decision history
  const history = [
    {
      sessionId: 'session_1',
      category: 'restaurant',
      completedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
      result: {
        chosen: 'Sakura Sushi',
        consensusLevel: 'high',
        participantCount: 4
      }
    }
  ];

  res.json(history);
});

module.exports = router;