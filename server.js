const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const PORT = 3000;
const API_KEY = '3450e2d5114c5b2128aea042c2cc7bd52ef5d5be8f096e78596ef858b21f6211';

app.use(cors());
app.use(express.static(__dirname));

app.get('/api/search', async (req, res) => {
  const query = req.query.q || 'iphone';
  
  // Запрос к Amazon через SerpApi (параметр k вместо q)
  const serpApiUrl = `https://serpapi.com/search?engine=amazon&k=${encodeURIComponent(query)}&api_key=${API_KEY}`;

  try {
    const response = await fetch(serpApiUrl);
    const data = await response.json();

    console.log("Ответ от SerpApi (Amazon):", data);

    const items = data.search_results || data.organic_results;

    if (items && Array.isArray(items)) {
      const formattedProducts = items.map((item, index) => {
        // Надежное извлечение числовой цены из ответа API
        let rawPrice = item.extracted_price;
        
        if (!rawPrice && item.price) {
          // Очищаем строку цены от символов вроде '$', букв и пробелов, оставляя только цифры и точку
          const cleaned = String(item.price).replace(/[^0-9.]/g, '');
          rawPrice = parseFloat(cleaned);
        }

        return {
          id: index + 1,
          title: item.title || 'Без названия',
          price: !isNaN(rawPrice) && rawPrice > 0 ? rawPrice : 99.99, // Дефолтная цена, если не удалось распарсить
          image: item.thumbnail || item.image || 'https://via.placeholder.com/150',
          category: 'Electronics'
        };
      });
      res.json(formattedProducts);
    } else {
      res.json([]);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка при запросе к SerpApi' });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен! Откройте в браузере: http://localhost:${PORT}`);
});