const fetch = require('node-fetch');

const API_KEY = '3450e2d5114c5b2128aea042c2cc7bd52ef5d5be8f096e78596ef858b21f6211';

module.exports = async (req, res) => {
  // Настраиваем CORS для Vercel
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  const query = req.query.q || 'iphone';
  const serpApiUrl = `https://serpapi.com/search?engine=amazon&k=${encodeURIComponent(query)}&api_key=${API_KEY}`;

  try {
    const response = await fetch(serpApiUrl);
    const data = await response.json();

    const items = data.search_results || data.organic_results;

    if (items && Array.isArray(items)) {
      const formattedProducts = items.map((item, index) => {
        let rawPrice = item.extracted_price;
        if (!rawPrice && item.price) {
          const cleaned = String(item.price).replace(/[^0-9.]/g, '');
          rawPrice = parseFloat(cleaned);
        }

        return {
          id: index + 1,
          title: item.title || 'Без названия',
          price: !isNaN(rawPrice) && rawPrice > 0 ? rawPrice : 99.99,
          image: item.thumbnail || item.image || 'https://via.placeholder.com/150',
          category: 'Electronics'
        };
      });
      return res.status(200).json(formattedProducts);
    } else {
      return res.status(200).json([]);
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Ошибка при запросе к SerpApi' });
  }
};