const express = require('express');
const router = express.Router();

// GET /api/restaurants/search - Search restaurants with filters
router.get('/search', async (req, res) => {
  try {
    const {
      location = 'default',
      radius = 5000,
      cuisine,
      priceLevel,
      minRating,
      features
    } = req.query;

    // Mock restaurant data for MVP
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
        phone: '(555) 123-4567',
        website: 'https://cozynook.com',
        hours: {
          monday: '11:00 AM - 10:00 PM',
          tuesday: '11:00 AM - 10:00 PM',
          wednesday: '11:00 AM - 10:00 PM',
          thursday: '11:00 AM - 10:00 PM',
          friday: '11:00 AM - 11:00 PM',
          saturday: '10:00 AM - 11:00 PM',
          sunday: '10:00 AM - 9:00 PM'
        },
        features: ['outdoor_seating', 'takeout', 'wheelchair_accessible'],
        description: 'A warm, family-friendly restaurant with comfort food classics and generous portions.',
        photos: [
          'https://picsum.photos/400/300?random=1',
          'https://picsum.photos/400/300?random=11',
          'https://picsum.photos/400/300?random=21'
        ]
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
        phone: '(555) 234-5678',
        website: 'https://sakurasushi.com',
        hours: {
          monday: 'Closed',
          tuesday: '5:00 PM - 10:00 PM',
          wednesday: '5:00 PM - 10:00 PM',
          thursday: '5:00 PM - 10:00 PM',
          friday: '5:00 PM - 11:00 PM',
          saturday: '4:00 PM - 11:00 PM',
          sunday: '4:00 PM - 9:00 PM'
        },
        features: ['takeout', 'delivery', 'vegetarian_options'],
        description: 'Fresh sushi and traditional Japanese dishes in modern setting with expert chefs.',
        photos: [
          'https://picsum.photos/400/300?random=2',
          'https://picsum.photos/400/300?random=12',
          'https://picsum.photos/400/300?random=22'
        ]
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
        phone: '(555) 345-6789',
        website: 'https://mamaspizza.com',
        hours: {
          monday: '11:00 AM - 11:00 PM',
          tuesday: '11:00 AM - 11:00 PM',
          wednesday: '11:00 AM - 11:00 PM',
          thursday: '11:00 AM - 11:00 PM',
          friday: '11:00 AM - 12:00 AM',
          saturday: '11:00 AM - 12:00 AM',
          sunday: '12:00 PM - 10:00 PM'
        },
        features: ['delivery', 'family_friendly', 'late_night'],
        description: 'Authentic wood-fired pizza and homemade pasta with recipes passed down through generations.',
        photos: [
          'https://picsum.photos/400/300?random=3',
          'https://picsum.photos/400/300?random=13',
          'https://picsum.photos/400/300?random=23'
        ]
      }
    ];

    // Apply filters
    let filteredRestaurants = [...mockRestaurants];

    if (cuisine) {
      const cuisines = Array.isArray(cuisine) ? cuisine : [cuisine];
      filteredRestaurants = filteredRestaurants.filter(r => 
        cuisines.some(c => r.cuisine.toLowerCase().includes(c.toLowerCase()))
      );
    }

    if (priceLevel) {
      filteredRestaurants = filteredRestaurants.filter(r => r.priceLevel <= parseInt(priceLevel));
    }

    if (minRating) {
      filteredRestaurants = filteredRestaurants.filter(r => r.rating >= parseFloat(minRating));
    }

    if (features) {
      const requestedFeatures = Array.isArray(features) ? features : [features];
      filteredRestaurants = filteredRestaurants.filter(r => 
        requestedFeatures.some(feature => r.features.includes(feature))
      );
    }

    res.json({
      results: filteredRestaurants,
      totalCount: filteredRestaurants.length,
      filters: {
        location,
        radius,
        cuisine,
        priceLevel,
        minRating,
        features
      },
      searchMetadata: {
        timestamp: new Date(),
        searchRadius: radius,
        location: location
      }
    });

  } catch (error) {
    console.error('Error searching restaurants:', error);
    res.status(500).json({ error: 'Failed to search restaurants' });
  }
});

// GET /api/restaurants/:id - Get detailed restaurant information
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  // Mock detailed restaurant data
  const restaurantDetails = {
    rest_1: {
      id: 'rest_1',
      name: 'The Cozy Corner',
      cuisine: 'American',
      rating: 4.5,
      reviewCount: 247,
      priceLevel: 2,
      distance: 0.8,
      imageUrl: 'https://picsum.photos/400/300?random=1',
      address: '123 Main St, Downtown',
      phone: '(555) 123-4567',
      website: 'https://cozynook.com',
      features: ['outdoor_seating', 'takeout', 'wheelchair_accessible', 'free_wifi'],
      description: 'A warm, family-friendly restaurant with comfort food classics and generous portions. Known for their famous mac and cheese and weekend brunch.',
      hours: {
        monday: '11:00 AM - 10:00 PM',
        tuesday: '11:00 AM - 10:00 PM',
        wednesday: '11:00 AM - 10:00 PM',
        thursday: '11:00 AM - 10:00 PM',
        friday: '11:00 AM - 11:00 PM',
        saturday: '10:00 AM - 11:00 PM',
        sunday: '10:00 AM - 9:00 PM'
      },
      menu: {
        appetizers: ['Loaded Nachos', 'Buffalo Wings', 'Onion Rings'],
        entrees: ['Famous Mac & Cheese', 'BBQ Burger', 'Chicken Alfredo', 'Fish & Chips'],
        desserts: ['Apple Pie', 'Chocolate Brownie', 'Ice Cream Sundae']
      },
      photos: [
        'https://picsum.photos/400/300?random=1',
        'https://picsum.photos/400/300?random=11',
        'https://picsum.photos/400/300?random=21',
        'https://picsum.photos/400/300?random=31'
      ],
      reviews: [
        {
          author: 'Sarah M.',
          rating: 5,
          text: 'Amazing comfort food! The mac and cheese is incredible.',
          date: '2024-01-15'
        },
        {
          author: 'Mike R.',
          rating: 4,
          text: 'Great atmosphere, friendly staff, generous portions.',
          date: '2024-01-10'
        }
      ]
    }
  };

  const restaurant = restaurantDetails[id];
  
  if (!restaurant) {
    return res.status(404).json({ error: 'Restaurant not found' });
  }

  res.json(restaurant);
});

// GET /api/restaurants/popular - Get popular restaurants
router.get('/popular', (req, res) => {
  const popularRestaurants = [
    {
      id: 'rest_2',
      name: 'Sakura Sushi',
      cuisine: 'Japanese',
      rating: 4.7,
      imageUrl: 'https://picsum.photos/400/300?random=2',
      popularityScore: 95
    },
    {
      id: 'rest_1',
      name: 'The Cozy Corner',
      cuisine: 'American',
      rating: 4.5,
      imageUrl: 'https://picsum.photos/400/300?random=1',
      popularityScore: 88
    }
  ];

  res.json(popularRestaurants);
});

// GET /api/restaurants/cuisines - Get available cuisine types
router.get('/cuisines', (req, res) => {
  const cuisines = [
    { id: 'american', name: 'American', count: 45 },
    { id: 'italian', name: 'Italian', count: 38 },
    { id: 'mexican', name: 'Mexican', count: 32 },
    { id: 'chinese', name: 'Chinese', count: 28 },
    { id: 'japanese', name: 'Japanese', count: 24 },
    { id: 'indian', name: 'Indian', count: 19 },
    { id: 'thai', name: 'Thai', count: 16 },
    { id: 'french', name: 'French', count: 12 },
    { id: 'mediterranean', name: 'Mediterranean', count: 15 },
    { id: 'seafood', name: 'Seafood', count: 22 }
  ];

  res.json(cuisines);
});

module.exports = router;