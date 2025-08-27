const axios = require('axios');
const WebScrapingService = require('./WebScrapingService');

class DecisionEngine {
  constructor() {
    this.restaurantCache = new Map();
    this.cacheTimeout = 30 * 60 * 1000; // 30 minutes
    this.scraper = new WebScrapingService();
  }

  async generateRecommendations(groupId, category, filters) {
    switch (category) {
      case 'restaurant':
        return await this.generateRestaurantRecommendations(filters);
      case 'movie':
        return await this.generateMovieRecommendations(filters);
      case 'activity':
        return await this.generateActivityRecommendations(filters);
      default:
        throw new Error(`Unsupported category: ${category}`);
    }
  }

  async generateRestaurantRecommendations(filters) {
    const location = filters.location || 'downtown';
    const cacheKey = `restaurants_${location}_${JSON.stringify(filters)}`;
    
    // Check cache first
    const cached = this.restaurantCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
      console.log(`📋 Using cached restaurant data for ${location}`);
      return this.applyFiltersToRestaurants(cached.data, filters);
    }

    try {
      // Try to scrape real restaurant data
      console.log(`🕷️ Scraping fresh restaurant data for ${location}...`);
      const scrapedRestaurants = await this.scraper.scrapeRestaurantsNearLocation(location, 20);
      
      if (scrapedRestaurants && scrapedRestaurants.length > 0) {
        // Cache the scraped data
        this.restaurantCache.set(cacheKey, {
          data: scrapedRestaurants,
          timestamp: Date.now()
        });
        
        console.log(`✅ Found ${scrapedRestaurants.length} restaurants via scraping`);
        return this.applyFiltersToRestaurants(scrapedRestaurants, filters);
      }
    } catch (error) {
      console.warn('⚠️ Scraping failed, falling back to mock data:', error.message);
    }

    // Fallback to enhanced mock data
    const mockRestaurants = [
      {
        id: 'rest_1',
        name: 'The Cozy Corner',
        cuisine: 'American',
        rating: 4.5,
        priceLevel: 2,
        distance: 0.8,
        imageUrl: 'https://picsum.photos/400/300?random=1',
        address: '123 Main St',
        description: 'A warm, family-friendly restaurant with comfort food classics',
        features: ['outdoor_seating', 'takeout', 'wheelchair_accessible']
      },
      {
        id: 'rest_2',
        name: 'Sakura Sushi',
        cuisine: 'Japanese',
        rating: 4.7,
        priceLevel: 3,
        distance: 1.2,
        imageUrl: 'https://picsum.photos/400/300?random=2',
        address: '456 Oak Ave',
        description: 'Fresh sushi and traditional Japanese dishes in modern setting',
        features: ['takeout', 'delivery', 'vegetarian_options']
      },
      {
        id: 'rest_3',
        name: 'Mama\'s Pizza Palace',
        cuisine: 'Italian',
        rating: 4.3,
        priceLevel: 1,
        distance: 0.5,
        imageUrl: 'https://picsum.photos/400/300?random=3',
        address: '789 Pine St',
        description: 'Authentic wood-fired pizza and homemade pasta',
        features: ['delivery', 'family_friendly', 'late_night']
      },
      {
        id: 'rest_4',
        name: 'Spice Garden',
        cuisine: 'Indian',
        rating: 4.4,
        priceLevel: 2,
        distance: 1.5,
        imageUrl: 'https://picsum.photos/400/300?random=4',
        address: '321 Elm Rd',
        description: 'Aromatic curries and traditional Indian specialties',
        features: ['vegetarian_options', 'vegan_options', 'takeout']
      },
      {
        id: 'rest_5',
        name: 'The Burger Joint',
        cuisine: 'American',
        rating: 4.2,
        priceLevel: 1,
        distance: 0.7,
        imageUrl: 'https://picsum.photos/400/300?random=5',
        address: '654 Cedar Ln',
        description: 'Gourmet burgers made with locally sourced ingredients',
        features: ['outdoor_seating', 'takeout', 'quick_service']
      },
      {
        id: 'rest_6',
        name: 'Ocean Breeze Seafood',
        cuisine: 'Seafood',
        rating: 4.6,
        priceLevel: 3,
        distance: 2.1,
        imageUrl: 'https://picsum.photos/400/300?random=6',
        address: '987 Harbor View',
        description: 'Fresh catch of the day with stunning waterfront views',
        features: ['waterfront_view', 'romantic', 'fine_dining']
      },
      {
        id: 'rest_7',
        name: 'Verde Mexican Grill',
        cuisine: 'Mexican',
        rating: 4.4,
        priceLevel: 2,
        distance: 1.0,
        imageUrl: 'https://picsum.photos/400/300?random=7',
        address: '147 Sunset Blvd',
        description: 'Vibrant flavors and fresh ingredients in every dish',
        features: ['outdoor_seating', 'happy_hour', 'vegetarian_options']
      },
      {
        id: 'rest_8',
        name: 'Noodle House',
        cuisine: 'Asian Fusion',
        rating: 4.1,
        priceLevel: 1,
        distance: 0.9,
        imageUrl: 'https://picsum.photos/400/300?random=8',
        address: '258 Grove St',
        description: 'Quick and delicious noodle bowls with Asian flair',
        features: ['quick_service', 'takeout', 'healthy_options']
      },
      {
        id: 'rest_9',
        name: 'The French Table',
        cuisine: 'French',
        rating: 4.8,
        priceLevel: 4,
        distance: 1.8,
        imageUrl: 'https://picsum.photos/400/300?random=9',
        address: '369 Maple Ave',
        description: 'Elegant French cuisine with impeccable service',
        features: ['fine_dining', 'romantic', 'wine_selection']
      },
      {
        id: 'rest_10',
        name: 'Healthy Harvest',
        cuisine: 'Healthy',
        rating: 4.3,
        priceLevel: 2,
        distance: 0.6,
        imageUrl: 'https://picsum.photos/400/300?random=10',
        address: '741 Wellness Way',
        description: 'Farm-to-table salads, bowls, and fresh juices',
        features: ['healthy_options', 'vegan_options', 'gluten_free']
      },
      {
        id: 'rest_11',
        name: 'BBQ Smokehouse',
        cuisine: 'BBQ',
        rating: 4.5,
        priceLevel: 2,
        distance: 1.3,
        imageUrl: 'https://picsum.photos/400/300?random=11',
        address: '852 Smoke Trail',
        description: 'Slow-smoked meats and classic southern sides',
        features: ['outdoor_seating', 'family_friendly', 'takeout']
      },
      {
        id: 'rest_12',
        name: 'Café Europa',
        cuisine: 'European',
        rating: 4.2,
        priceLevel: 2,
        distance: 0.4,
        imageUrl: 'https://picsum.photos/400/300?random=12',
        address: '159 Heritage Lane',
        description: 'Cozy European café with pastries and coffee',
        features: ['coffee', 'pastries', 'wifi', 'quiet_atmosphere']
      },
      {
        id: 'rest_13',
        name: 'Dragon Palace',
        cuisine: 'Chinese',
        rating: 4.0,
        priceLevel: 1,
        distance: 1.1,
        imageUrl: 'https://picsum.photos/400/300?random=13',
        address: '753 Lucky Street',
        description: 'Traditional Chinese dishes with modern presentation',
        features: ['takeout', 'delivery', 'large_portions']
      },
      {
        id: 'rest_14',
        name: 'Tapas & More',
        cuisine: 'Spanish',
        rating: 4.4,
        priceLevel: 3,
        distance: 1.6,
        imageUrl: 'https://picsum.photos/400/300?random=14',
        address: '486 Flamenco Road',
        description: 'Authentic Spanish tapas and sangria',
        features: ['happy_hour', 'outdoor_seating', 'live_music']
      },
      {
        id: 'rest_15',
        name: 'Local Diner',
        cuisine: 'American',
        rating: 4.1,
        priceLevel: 1,
        distance: 0.3,
        imageUrl: 'https://picsum.photos/400/300?random=15',
        address: '975 Hometown Ave',
        description: 'Classic diner fare with generous portions',
        features: ['breakfast_all_day', 'family_friendly', 'quick_service']
      }
    ];

    // Cache mock data too
    this.restaurantCache.set(cacheKey, {
      data: mockRestaurants,
      timestamp: Date.now()
    });

    // Apply filters and return
    return this.applyFiltersToRestaurants(mockRestaurants, filters);
  }

  applyFiltersToRestaurants(restaurants, filters) {
    let filteredRestaurants = [...restaurants];

    if (filters.maxDistance) {
      filteredRestaurants = filteredRestaurants.filter(r => r.distance <= filters.maxDistance);
    }

    if (filters.maxPriceLevel) {
      filteredRestaurants = filteredRestaurants.filter(r => r.priceLevel <= filters.maxPriceLevel);
    }

    if (filters.minRating) {
      filteredRestaurants = filteredRestaurants.filter(r => r.rating >= filters.minRating);
    }

    if (filters.cuisines && filters.cuisines.length > 0) {
      filteredRestaurants = filteredRestaurants.filter(r => 
        filters.cuisines.some(cuisine => 
          r.cuisine.toLowerCase().includes(cuisine.toLowerCase())
        )
      );
    }

    if (filters.features && filters.features.length > 0) {
      filteredRestaurants = filteredRestaurants.filter(r => 
        filters.features.some(feature => r.features && r.features.includes(feature))
      );
    }

    // Shuffle and return up to 15 options
    return this.shuffleArray(filteredRestaurants).slice(0, 15);
  }

  async generateMovieRecommendations(filters) {
    // Mock movie data for MVP
    const mockMovies = [
      {
        id: 'movie_1',
        title: 'The Adventure Begins',
        genre: 'Action',
        rating: 'PG-13',
        duration: 125,
        imdbRating: 7.8,
        imageUrl: 'https://picsum.photos/300/450?random=21',
        showtimes: ['2:00 PM', '5:30 PM', '8:45 PM'],
        description: 'An epic adventure that will keep you on the edge of your seat'
      },
      {
        id: 'movie_2',
        title: 'Laugh Out Loud',
        genre: 'Comedy',
        rating: 'PG',
        duration: 98,
        imdbRating: 6.9,
        imageUrl: 'https://picsum.photos/300/450?random=22',
        showtimes: ['1:15 PM', '4:00 PM', '7:20 PM'],
        description: 'A hilarious comedy that will have you rolling in the aisles'
      }
      // Add more mock movies as needed
    ];

    return this.shuffleArray(mockMovies).slice(0, 15);
  }

  async generateActivityRecommendations(filters) {
    // Mock activity data for MVP
    const mockActivities = [
      {
        id: 'activity_1',
        name: 'Escape Room Challenge',
        category: 'Entertainment',
        duration: 60,
        priceRange: '$$',
        rating: 4.5,
        imageUrl: 'https://picsum.photos/400/300?random=31',
        location: 'Downtown Entertainment District',
        description: 'Test your puzzle-solving skills in our themed escape rooms'
      },
      {
        id: 'activity_2',
        name: 'Mini Golf Adventure',
        category: 'Recreation',
        duration: 90,
        priceRange: '$',
        rating: 4.2,
        imageUrl: 'https://picsum.photos/400/300?random=32',
        location: 'Family Fun Center',
        description: '18 holes of creative mini golf with fun obstacles'
      }
      // Add more mock activities as needed
    ];

    return this.shuffleArray(mockActivities).slice(0, 15);
  }

  async calculateConsensus(groupId, allDecisions) {
    const scoring = {
      'love': 3,
      'like': 2,
      'skip': 0,
      'dislike': -1
    };

    const optionScores = {};
    const optionDetails = {};

    // Calculate weighted scores for each option
    Object.entries(allDecisions).forEach(([optionId, decisions]) => {
      let totalScore = 0;
      let positiveVotes = 0;
      let negativeVotes = 0;
      let totalVotes = decisions.length;

      decisions.forEach(decision => {
        const score = scoring[decision.decision] || 0;
        totalScore += score;
        
        if (score > 0) positiveVotes++;
        if (score < 0) negativeVotes++;
      });

      // Calculate consensus metrics
      const averageScore = totalVotes > 0 ? totalScore / totalVotes : 0;
      const positiveRatio = totalVotes > 0 ? positiveVotes / totalVotes : 0;
      const controversyScore = Math.abs(positiveVotes - negativeVotes) / totalVotes;

      optionScores[optionId] = {
        totalScore: totalScore,
        averageScore: averageScore,
        positiveVotes: positiveVotes,
        negativeVotes: negativeVotes,
        totalVotes: totalVotes,
        positiveRatio: positiveRatio,
        controversyScore: controversyScore,
        consensusScore: averageScore * (1 - controversyScore) // Higher consensus = less controversy
      };

      optionDetails[optionId] = {
        decisions: decisions,
        summary: {
          love: decisions.filter(d => d.decision === 'love').length,
          like: decisions.filter(d => d.decision === 'like').length,
          skip: decisions.filter(d => d.decision === 'skip').length,
          dislike: decisions.filter(d => d.decision === 'dislike').length
        }
      };
    });

    // Sort options by consensus score
    const rankedOptions = Object.entries(optionScores)
      .sort(([, a], [, b]) => b.consensusScore - a.consensusScore)
      .map(([optionId, scores]) => ({
        optionId: optionId,
        ...scores,
        details: optionDetails[optionId]
      }));

    // Return top choices and analysis
    return {
      topChoices: rankedOptions.slice(0, 4),
      allResults: rankedOptions,
      groupSize: Object.values(allDecisions)[0]?.length || 0,
      consensusLevel: this.calculateOverallConsensus(rankedOptions),
      recommendedChoice: rankedOptions[0]?.optionId || null,
      timestamp: new Date()
    };
  }

  calculateOverallConsensus(rankedOptions) {
    if (rankedOptions.length === 0) return 0;
    
    const topChoice = rankedOptions[0];
    const consensusLevel = topChoice.positiveRatio * (1 - topChoice.controversyScore);
    
    if (consensusLevel >= 0.8) return 'high';
    if (consensusLevel >= 0.6) return 'moderate';
    if (consensusLevel >= 0.4) return 'low';
    return 'very_low';
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Future: Integrate with real APIs
  async fetchGooglePlacesData(location, category, radius = 5000) {
    // TODO: Implement Google Places API integration
    // const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    // const response = await axios.get(`https://maps.googleapis.com/maps/api/place/nearbysearch/json`, {
    //   params: {
    //     location: `${location.lat},${location.lng}`,
    //     radius: radius,
    //     type: category,
    //     key: apiKey
    //   }
    // });
    // return response.data.results;
  }
}

module.exports = DecisionEngine;