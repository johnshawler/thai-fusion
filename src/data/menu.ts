/**
 * The full menu, transcribed from thaifusionwv.com/menu-2.
 * `img` is a file stem in /public/images (`<img>.webp` and `<img>-sm.webp`).
 */
export type Tag = 'spicy' | 'raw';

export interface Item {
  name: string;
  price?: string;
  desc?: string;
  img?: string;
  tags?: Tag[];
  season?: string;
}

export interface Category {
  id: string;
  title: string;
  note?: string;
  items?: Item[];
  /** Two-price table (sushi / sashimi). */
  table?: { cols: [string, string]; rows: [name: string, a: string, b: string][] };
  /** Lunch-style cards with pick lists. */
  sets?: { name: string; price: string; desc?: string; lists?: { title?: string; items: { name: string; tags?: Tag[] }[] }[] }[];
  photos?: { img: string; alt: string }[];
}

export interface Kitchen {
  id: 'thai' | 'sushi' | 'lunch';
  label: string;
  blurb: string;
  categories: Category[];
}

const PROTEIN = 'Choice of chicken, pork or tofu (beef or shrimp +$3).';
const WITH_RICE = 'Served with steamed rice (sub fried rice +$4.50).';

export const menu: Kitchen[] = [
  {
    id: 'thai',
    label: 'Thai Kitchen',
    blurb: 'Curries, noodles, stir-fry and soups, spiced from medium to Thai hot.',
    categories: [
      {
        id: 'thai-appetizers',
        title: 'Appetizers',
        items: [
          { name: 'Edamame', price: '$6', img: 'edamame', desc: 'Tender, steamed soy beans lightly seasoned with salt. Also available spicy (+$1.50).' },
          { name: 'Gyoza (5)', price: '$7', img: 'gyoza', desc: 'Crispy fried pork dumplings, served with a savory sauce.' },
          { name: 'Spring Roll', price: '$6', img: 'spring-roll', desc: 'Crispy fried classic with cabbage, carrot and glass noodles. Served with sweet and sour sauce.' },
          { name: 'Chicken Satay (4)', price: '$10', img: 'satay', desc: 'Grilled chicken marinated in Thai curry powder. Served on bamboo skewers with peanut sauce and cucumber sauce.' },
          { name: 'Crab Rangoon (5)', price: '$7', img: 'crab-rangoon', desc: 'Crispy wonton wrappers filled with cream cheese and crab mixture, served with sweet and sour sauce.' },
          { name: 'TF Wings (5)', price: '$10', img: 'wings', tags: ['spicy'], desc: 'Deep-fried chicken wings with Thai Fusion Zing sauce.' },
        ],
      },
      {
        id: 'thai-salads',
        title: 'Salads',
        items: [
          { name: 'House Salad', price: '$7', img: 'house-salad', desc: 'Lettuce, cucumber, carrot and tomato, served with Thai peanut or ginger dressing.' },
          { name: 'Namtok Beef Salad', price: '$17', img: 'namtok', desc: 'Grilled beef sliced thin with roasted rice, red onion, scallions, cilantro and lettuce leaves.' },
          { name: 'Papaya Salad', price: '$12', img: 'papaya-salad', desc: 'Shredded green papaya, tomato, carrot, peanut and Thai herbs with a sour, sweet and salty sauce.' },
          { name: 'Laab Chicken Salad', price: '$14', img: 'laab', desc: 'A Thai favorite! Chopped chicken cooked with roasted rice, red onion, scallions and cilantro.' },
        ],
      },
      {
        id: 'soups',
        title: 'Soups',
        note: 'Tom Kha and Tom Yum: choice of chicken, tofu or vegetables (shrimp +$3).',
        items: [
          { name: 'Tom Kha Soup', price: '$8', img: 'tom-kha', desc: 'Popular Thai soup made with coconut milk, lime juice, lemongrass, galanga root, mushroom, bell pepper and onion, topped with scallions.' },
          { name: 'Tom Yum Soup', price: '$8', img: 'tom-yum', tags: ['spicy'], desc: 'Spicy and sour soup made with lime juice, lemongrass, chili, mushroom, bell pepper, tomato and onion, topped with scallions.' },
          { name: 'Wonton Soup', price: '$8', img: 'wonton-soup', desc: 'Pork wrapped in soft wontons with bean sprouts, topped with scallions.' },
          { name: 'Veggie Soup', price: '$6', img: 'veggie-soup', desc: 'Clear broth with cabbage, carrot, bean sprouts, broccoli and green onion.' },
          { name: 'Miso Soup', price: '$3', img: 'miso-soup', desc: 'The soup of Japan. A miso broth mixed with tofu and wakame.' },
          { name: 'Pork Ribs Noodle Soup', img: 'pork-ribs-noodle-soup', season: 'Winter', desc: 'Pork rib broth with rice noodle, carrot, bean sprouts, scallions and cilantro, with wonton chips on top.' },
        ],
      },
      {
        id: 'curry',
        title: 'Curry',
        note: `${PROTEIN} ${WITH_RICE}`,
        items: [
          { name: 'Red Curry', price: '$18', img: 'red-curry', tags: ['spicy'], desc: 'Red curry paste, coconut milk, bamboo shoot, bell pepper, green bean and basil.' },
          { name: 'Green Curry', price: '$18', img: 'green-curry', tags: ['spicy'], desc: 'Green curry paste, coconut milk, bamboo shoot, bell pepper, green bean and basil.' },
          { name: 'Yellow Curry', price: '$18', img: 'yellow-curry', tags: ['spicy'], desc: 'Yellow curry paste, coconut milk, potato, onion and peanut.' },
          { name: 'Panang Curry', price: '$18', img: 'panang-curry', tags: ['spicy'], desc: 'Panang curry paste, coconut milk, broccoli, carrot and bell pepper.' },
          { name: 'Pineapple Curry', price: '$18', img: 'pineapple-curry', tags: ['spicy'] },
          { name: 'Pumpkin Curry', price: '$18', img: 'pumpkin-curry', tags: ['spicy'], season: 'Fall', desc: 'Mixed red and green curry paste, coconut milk, Japanese pumpkin and bell pepper.' },
        ],
      },
      {
        id: 'noodles',
        title: 'Noodles',
        note: PROTEIN,
        items: [
          { name: 'Pad Thai', price: '$17', img: 'pad-thai', desc: 'Thailand’s famous noodle dish! Stir-fried rice noodle with egg, green onion, bean sprouts and ground peanut.' },
          { name: 'Pad Se Ew', price: '$17', img: 'pad-se-ew', desc: 'Stir-fried wide rice noodle with egg, broccoli and carrot in a brown sauce.' },
          { name: 'Pad Ke Mao', price: '$17', img: 'pad-ke-mao', tags: ['spicy'], desc: 'Stir-fried wide rice noodle with onion, bamboo shoot, bell pepper, green bean, basil and a chili sauce.' },
        ],
      },
      {
        id: 'fried-rice',
        title: 'Fried Rice',
        note: PROTEIN,
        items: [
          { name: 'Thai Fusion Fried Rice', price: '$17', img: 'fried-rice', desc: 'Stir-fried rice with egg, onion and tomato, with scallions on top.' },
          { name: 'Basil Fried Rice', price: '$17', img: 'basil-fried-rice', tags: ['spicy'], desc: 'Stir-fried rice with egg, onion, bell pepper and basil with a chili sauce.' },
          { name: 'Pineapple Fried Rice', price: '$17', img: 'pineapple-fried-rice', desc: 'Stir-fried rice with egg, onion, pineapple, cashew nut and turmeric powder, with scallions on top.' },
        ],
      },
      {
        id: 'stir-fry',
        title: 'Stir-Fry',
        note: `${PROTEIN} ${WITH_RICE}`,
        items: [
          { name: 'Pad Ka Paow', price: '$17', img: 'pad-ka-paow', tags: ['spicy'], desc: 'Stir-fry with fresh basil leaf, bell pepper, bamboo shoot, onion and green bean.' },
          { name: 'Sweet and Sour', price: '$17', img: 'sweet-and-sour', desc: 'Stir-fry with bell pepper, onion, pineapple and carrot.' },
          { name: 'Cashew Nut Stir-Fry', price: '$18', img: 'cashew-nut', tags: ['spicy'], desc: 'Stir-fry with cashew nut, bell pepper, carrot, mushroom and onion, with scallions on top.' },
          { name: 'Garlic Stir-Fry', price: '$17', img: 'garlic-stir-fry', desc: 'Stir-fry with cabbage, carrot and broccoli, with dry garlic on top.' },
          { name: 'Vegetable Stir-Fry', price: '$17', desc: 'Stir-fry with green bean, cabbage, carrot, onion and broccoli.' },
          { name: 'Mongolian Beef', price: '$22', img: 'mongolian-beef' },
        ],
      },
      {
        id: 'special-entree',
        title: 'Special Entrée',
        note: WITH_RICE,
        items: [
          { name: 'Tiger Tear', price: '$30', img: 'tiger-tear', desc: 'Grilled steak (10 oz.) served with steamed vegetables and special tiger tear sauce.' },
          { name: 'Steak Teriyaki', price: '$30', img: 'steak-teriyaki', desc: 'Japanese-style grilled steak (10 oz.) served with steamed vegetables and teriyaki sauce.' },
          { name: 'Salmon Teriyaki', price: '$22', img: 'salmon-teriyaki', desc: 'Japanese-style grilled salmon served with steamed vegetables and teriyaki sauce.' },
          { name: 'Chicken Teriyaki', price: '$20', img: 'chicken-teriyaki', desc: 'Japanese-style grilled chicken served with steamed vegetables and teriyaki sauce.' },
        ],
      },
      {
        id: 'kids',
        title: 'Kid’s Menu',
        note: 'For children under 10 years, please.',
        items: [
          { name: 'Kid’s Chicken Nuggets', price: '$9', img: 'kids-nuggets', desc: 'Deep-fried chicken nuggets served with fries or rice (sub fried rice +$4.50).' },
          { name: 'Kid’s Chicken Tenders', img: 'kids-tenders', desc: 'Deep-fried chicken tenders served with fries or rice (sub fried rice +$4.50).' },
          { name: 'Kid’s Fried Rice', img: 'kids-fried-rice', desc: 'Stir-fried rice with chicken, egg, onion and tomato.' },
        ],
      },
      {
        id: 'sides',
        title: 'Side Orders',
        items: [
          { name: 'Steamed Jasmine Rice', price: '$3' },
          { name: 'Sticky Rice', price: '$3' },
          { name: 'Steamed Brown Rice', price: '$3' },
          { name: 'Steamed Rice Noodle', price: '$3' },
          { name: 'Steamed Vegetables', price: '$3' },
          { name: 'Side Fried Rice', price: '$7' },
        ],
      },
      {
        id: 'desserts',
        title: 'Desserts',
        items: [
          { name: 'Mango Sticky Rice', price: '$8', img: 'mango-sticky-rice', desc: 'Sweet sticky rice served with mango and sweet coconut milk.' },
          { name: 'Fried Banana and Ice Cream', price: '$8', img: 'fried-banana', desc: 'Deep-fried banana served with vanilla ice cream.' },
          { name: 'Cheesecake', price: '$8', img: 'cheesecake', desc: 'Cheesecake drizzled with chocolate sauce, with whipped cream and strawberries.' },
          { name: 'Ice Cream', price: '$4', img: 'ice-cream', desc: 'Vanilla or chocolate, served with a waffle cone and whipped cream with sprinkles.' },
        ],
      },
    ],
  },
  {
    id: 'sushi',
    label: 'Sushi Bar',
    blurb: 'Rolls, sashimi, poke and the Thai Fusion Boat, cut to order.',
    categories: [
      {
        id: 'japanese-appetizers',
        title: 'Japanese Appetizers',
        items: [
          { name: 'Hamachi Carpaccio', price: '$15', img: 'hamachi-carpaccio', tags: ['raw'], desc: 'Thin slices of hamachi, jalapeño, scallions, masago and ponzu sauce.' },
          { name: 'Tuna Tataki', price: '$15', img: 'tuna-tataki', tags: ['raw'], desc: 'Thin slices of seared tuna, scallions, masago, sesame seeds and ponzu sauce.' },
          { name: 'TTT · Tasty Tuna Tower', price: '$15', img: 'tuna-tower', tags: ['raw'], desc: 'Fresh tuna, avocado, scallions, masago and spicy mayo, with seaweed salad on top.' },
          { name: 'Spicy Tuna or Salmon Crispy Rice', price: '$15', img: 'crispy-rice', tags: ['raw'], desc: 'Crispy sushi rice, fresh tuna or salmon, jalapeño, scallions, masago, spicy mayo and eel sauce.' },
          { name: 'Spicy Tuna Salad', price: '$15', img: 'spicy-tuna-salad', tags: ['raw'], desc: 'Fresh tuna, avocado, cucumber, scallions, carrot, masago and kimchi sauce.' },
          { name: 'Spicy Mixed Seafood Salad', price: '$15', img: 'seafood-salad', desc: 'Octopus, conch, shrimp, crab stick, cucumber, scallions, masago and kimchi sauce.' },
          { name: 'Crab Avocado Salad', price: '$10', img: 'crab-avocado-salad', desc: 'Crab stick, jalapeño, mayonnaise, avocado, masago and green salad.' },
        ],
      },
      {
        id: 'rolls-8',
        title: 'Sushi Rolls',
        note: '8 pieces.',
        items: [
          { name: 'California Roll', price: '$8', img: 'california-roll', desc: 'Crab stick, cucumber, avocado and masago.' },
          { name: 'Salmon Avocado Roll', price: '$9', img: 'salmon-avocado-roll', tags: ['raw'], desc: 'Salmon and avocado.' },
          { name: 'Spicy Tuna Roll', price: '$9', img: 'spicy-tuna-roll', tags: ['raw'], desc: 'Tuna, scallion and spicy kimchi sauce.' },
          { name: 'Spicy Salmon Roll', price: '$9', tags: ['raw'], desc: 'Salmon, scallion and spicy kimchi sauce.' },
          { name: 'JB Roll', price: '$8', img: 'jb-roll', tags: ['raw'], desc: 'Salmon and cream cheese.' },
          { name: 'JB Tempura Roll', price: '$9', img: 'jb-tempura-roll', tags: ['raw'], desc: 'Salmon and cream cheese, deep-fried.' },
          { name: 'Volcano Roll', price: '$11', img: 'volcano-roll', desc: 'Baked mixed seafood on a California roll, with spicy mayo and eel sauce.' },
          { name: 'Crunchy Shrimp Roll', price: '$11', img: 'crunchy-shrimp-roll', desc: 'Cucumber, cream cheese, steamed shrimp, tempura flakes, spicy mayo and eel sauce.' },
          { name: 'Vegetable Roll', price: '$7', desc: 'Cucumber, avocado, asparagus, carrot and pickled radish.' },
        ],
      },
      {
        id: 'rolls-10',
        title: 'Big Rolls',
        note: '10 pieces.',
        items: [
          { name: 'Rainbow Dragon Roll', price: '$19', img: 'rainbow-dragon-roll', tags: ['raw'], desc: 'Shrimp tempura and asparagus, with chef’s selection of fish and avocado on top, spicy mayo and eel sauce.' },
          { name: 'Green Dragon Roll', price: '$17', img: 'green-dragon-roll', desc: 'Shrimp tempura and asparagus, topped with sliced avocado, spicy mayo and eel sauce.' },
          { name: 'Spider Roll', price: '$15', img: 'spider-roll', desc: 'Soft shell crab, asparagus, avocado, masago, spicy mayo and eel sauce.' },
          { name: 'Shrimp Tempura Roll', price: '$15', img: 'shrimp-tempura-roll', desc: 'Shrimp tempura, asparagus, avocado, masago and eel sauce.' },
        ],
      },
      {
        id: 'special-rolls',
        title: 'Special Rolls',
        items: [
          { name: 'Sea of Love Roll', price: '$18', img: 'sea-of-love-roll', desc: 'Shrimp tempura, cucumber, cream cheese and avocado, topped with seared salmon, tempura flakes, spicy mayo and eel sauce.' },
          { name: 'Sexy Lady Roll', price: '$20', img: 'sexy-lady-roll', desc: 'Blue crab, shrimp tempura and avocado with crab mix, masago, tempura flakes, eel sauce and spicy mayo on top.' },
          { name: 'Sunset Roll', price: '$18', img: 'sunset-roll', desc: 'Spicy tuna and cream cheese, deep-fried, topped with mixed tuna, avocado, spicy mayo and eel sauce.' },
          { name: 'Double Eel Roll', price: '$19', img: 'double-eel-roll', desc: 'Eel, cucumber and avocado with eel on top, masago, spicy mayo and eel sauce.' },
          { name: 'Thai Fusion Roll', price: '$21', desc: 'California roll, Salmon Avocado roll and Vegetable roll.' },
          { name: 'Lobster Tail Roll', price: 'Market price', img: 'lobster-roll' },
        ],
      },
      {
        id: 'combos',
        title: 'Sushi & Sashimi Combos',
        items: [
          { name: 'Thai Fusion Boat', price: '$59', img: 'boat', tags: ['raw'], desc: 'Sashimi (9), sushi (12), Rainbow Roll, Spicy Tuna Roll and chef’s special.' },
          { name: 'Sashimi Mori (16 pc)', price: '$30', img: 'sashimi-mori', tags: ['raw'], desc: 'Tuna, salmon, yellowtail, white tuna and chef’s special.' },
          { name: 'Sashimi Appetizer (9 pc)', price: '$18', img: 'sashimi-appetizer', tags: ['raw'], desc: 'Tuna, salmon and white tuna.' },
          { name: 'TF Bento Box', price: '$20', img: 'bento', tags: ['raw'], desc: '6 pieces of sashimi, 3 pieces of sushi, seaweed salad and choice of California Roll or Spicy Tuna Roll.' },
        ],
      },
      {
        id: 'poke',
        title: 'Poke Bowls',
        note: 'With chef sauce, avocado, cucumber, edamame, seaweed, scallion, masago and sushi rice.',
        items: [
          { name: 'Salmon Poke Bowl', price: '$17', img: 'salmon-poke', tags: ['raw'] },
          { name: 'Tuna Poke Bowl', price: '$17', tags: ['raw'] },
          { name: 'Hamachi Poke Bowl', price: '$18', tags: ['raw'] },
        ],
      },
      {
        id: 'nigiri',
        title: 'Sushi & Sashimi',
        note: '2 pieces per order.',
        table: {
          cols: ['Sushi', 'Sashimi'],
          rows: [
            ['Maguro (Tuna)', '$6', '$8'],
            ['Hamachi (Yellowtail)', '$7', '$9'],
            ['Sake (Salmon)', '$6', '$8'],
            ['White Tuna (Escolar)', '$6', '$8'],
            ['Ebi (Shrimp)', '$5', '$5'],
            ['Crab Stick', '$5', '$5'],
            ['Tako (Octopus)', '$6', '$8'],
            ['Conch', '$6', '$8'],
            ['Ikura (Salmon Roe)', '$6', '$8'],
            ['Unagi (Eel)', '$6', '$8'],
            ['Tobiko (Flying Fish Roe)', '$6', '$8'],
            ['Masago (Capelin Roe)', '$6', '$8'],
          ],
        },
      },
    ],
  },
  {
    id: 'lunch',
    label: 'Lunch Specials',
    blurb: 'Served from open until 3:00 PM, Tuesday through Friday.',
    categories: [
      {
        id: 'lunch-combos',
        title: 'Sushi Lunch',
        sets: [
          {
            name: 'Pick 2 Combo',
            price: '$17',
            desc: 'Choose one sushi roll and one Thai dish. No substitutions, please.',
            lists: [
              {
                title: 'Pick a roll',
                items: [
                  { name: 'Crunchy Shrimp Roll' },
                  { name: 'California Roll' },
                  { name: 'Spicy Tuna Roll', tags: ['raw'] },
                  { name: 'Salmon Avocado Roll', tags: ['raw'] },
                ],
              },
              {
                title: 'Pick a Thai dish',
                items: [
                  { name: 'Chicken Basil', tags: ['spicy'] },
                  { name: 'Chicken Pad Thai' },
                  { name: 'Chicken Green Curry', tags: ['spicy'] },
                ],
              },
            ],
          },
          { name: 'Lunch Bento Box', price: '$15', desc: '4 pieces of sashimi (chef’s selection), seaweed salad, gyoza and choice of California Roll or Spicy Tuna Roll.' },
          { name: 'Lunch Sushi Combo', price: '$15', desc: 'California Roll and 6 pieces of sushi (chef’s selection).' },
          { name: 'Lunch Sashimi Combo', price: '$15', desc: 'Tuna, salmon, hamachi and white tuna.' },
        ],
        photos: [
          { img: 'lunch-bento', alt: 'Lunch bento box with sashimi, sushi roll and seaweed salad' },
          { img: 'lunch-combo', alt: 'Pick 2 lunch combo with a sushi roll and a Thai dish' },
          { img: 'lunch-california', alt: 'California roll lunch plate' },
        ],
      },
      {
        id: 'lunch-thai',
        title: 'Thai Lunch',
        note: 'Choice of chicken, tofu or pork (beef or shrimp +$3).',
        sets: [
          { name: 'Lunch Curry', price: '$14', lists: [{ items: [{ name: 'Red Curry', tags: ['spicy'] }, { name: 'Panang Curry', tags: ['spicy'] }, { name: 'Green Curry', tags: ['spicy'] }, { name: 'Yellow Curry', tags: ['spicy'] }] }] },
          { name: 'Lunch Stir-Fry', price: '$13', desc: 'Served with steamed rice.', lists: [{ items: [{ name: 'Thai Basil', tags: ['spicy'] }, { name: 'Cashew Nut' }, { name: 'Thai Garlic' }, { name: 'Sweet and Sour' }] }] },
          { name: 'Lunch Noodles', price: '$13', lists: [{ items: [{ name: 'Pad Thai' }, { name: 'Pad Se Ew' }, { name: 'Pad Ke Mao', tags: ['spicy'] }] }] },
          { name: 'Lunch Fried Rice', price: '$13', lists: [{ items: [{ name: 'Thai Fusion Fried Rice' }, { name: 'Basil Fried Rice', tags: ['spicy'] }, { name: 'Pineapple Fried Rice' }] }] },
        ],
        photos: [
          { img: 'lunch-panang', alt: 'Lunch panang curry with rice' },
          { img: 'lunch-green', alt: 'Lunch green curry with rice' },
          { img: 'lunch-pad-thai', alt: 'Lunch pad thai' },
        ],
      },
    ],
  },
];

export const menuNotes = [
  'Spicy dishes can be ordered from Medium to Thai Hot.',
  'Please advise us if you have any food-related allergies before ordering.',
  'Consuming raw or undercooked meats, poultry, seafood, shellfish or eggs may increase your risk of foodborne illness.',
];

/** Photo strip under the hero. */
export const taste: { img: string; name: string; target: string }[] = [
  { img: 'boat', name: 'Thai Fusion Boat', target: 'combos' },
  { img: 'pad-thai', name: 'Pad Thai', target: 'noodles' },
  { img: 'rainbow-dragon-roll', name: 'Rainbow Dragon Roll', target: 'rolls-10' },
  { img: 'green-curry', name: 'Green Curry', target: 'curry' },
  { img: 'tiger-tear', name: 'Tiger Tear', target: 'special-entree' },
  { img: 'sashimi-mori', name: 'Sashimi Mori', target: 'combos' },
  { img: 'tom-yum', name: 'Tom Yum Soup', target: 'soups' },
  { img: 'mango-sticky-rice', name: 'Mango Sticky Rice', target: 'desserts' },
];
