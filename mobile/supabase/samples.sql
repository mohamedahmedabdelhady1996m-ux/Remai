-- Sample products that show the store at work. Not a migration: run once by hand, only on a store with no products.
-- The owner removes them from the products page of the owner app. Same list as packages/core/src/demo.ts.
do $$ begin
  if exists (select 1 from public.store_products) then raise exception 'The store already has products.'; end if;
end $$;
insert into public.product_categories (department, name, sort) values ('accessories', 'نضارات', 6) on conflict do nothing;
with s (n, category, name, description, price, before, cost, images, featured, colors, sizes, stock) as (values
  (1,'فساتين','فستان ستان نبيتي','ستان تقيل بيقع على الجسم بنعومة، وسط متكسّر وكم واسع بأسورة. بطانة كاملة وكم طويل.',1450,1800,720,array['sample/c-gown.webp','sample/c-gown-2.webp']::text[],true,array['نبيتي','كحلي','أسود']::text[],array['S','M','L','XL']::text[],array[3, 6, 4, 2]),
  (2,'عبايات وإسدالات','عباية كتان مطرّزة','كتان خفيف للنهار والسهرة، بتطريز دهبي على الكم. مفتوحة من قدام بكباسين مخفية.',1290,null,610,array['sample/c-abaya.webp','sample/c-abaya-2.webp']::text[],true,array['بيج','أسود']::text[],array['52','54','56','58']::text[],array[2, 5, 4, 1]),
  (3,'خواتم','خاتم زيركون وردي','حجر زيركون وردي بإطار فصوص، مطلي دهب.',420,560,150,array['sample/c-ring.webp','sample/c-ring-2.webp']::text[],true,array['دهبي','فضي']::text[],array['6','7','8']::text[],array[4, 5, 3]),
  (4,'شنط','شنطة يد بقفل دهبي','شكل ثابت بيد قصيرة وحزام كتف بيتشال. جيب داخلي بسوستة.',980,null,460,array['sample/c-bag-teal.webp']::text[],false,array['تركواز','أسود']::text[],array['']::text[],array[3]),
  (5,'كعب','كعب ستيليتو بيج','كعب 8 سم بنعل داخلي مبطّن، لون بيمشي مع كل حاجة.',760,null,350,array['sample/c-heels.webp','sample/c-heels-2.webp']::text[],true,array['بيج']::text[],array['37','38','39','40']::text[],array[2, 4, 5, 2]),
  (6,'عقود','سلسلة لؤلؤة','سلسلة رفيعة بلؤلؤة واحدة. طولها 42 سم وبتتوسع 5 سم.',340,null,120,array['sample/c-pearl.webp','sample/c-pearl-2.webp']::text[],false,array['دهبي']::text[],array['']::text[],array[12]),
  (7,'فساتين','فستان شيفون تركواز','شيفون طبقات بيتحرك معاكي، كم واسع ووسط بأستك.',1180,1390,560,array['sample/c-teal.webp','sample/c-teal-2.webp']::text[],true,array['تركواز']::text[],array['S','M','L']::text[],array[2, 3, 2]),
  (8,'عبايات وإسدالات','عباية سوداء مفتوحة','كريب أسود بقصّة مستقيمة، بتتلبس مفتوحة فوق أي طقم.',1090,null,520,array['sample/c-abaya-black.webp','sample/c-abaya-black-2.webp']::text[],false,array['أسود']::text[],array['52','54','56']::text[],array[3, 4, 2]),
  (9,'عقود','عقد سلاسل طبقات','تلات سلاسل في قطعة واحدة، بميدالية. مطلي دهب.',390,480,140,array['sample/c-layers.webp','sample/c-layers-2.webp']::text[],false,array['دهبي']::text[],array['']::text[],array[9]),
  (10,'شنط','شنطة جلد هافان','جلد محبّب بيد قصيرة وقفل دهبي. شكل ثابت، بجيب داخلي بسوستة.',1150,null,590,array['sample/c-bag.webp','sample/c-bag-2.webp']::text[],true,array['جملي']::text[],array['']::text[],array[4]),
  (11,'فساتين','فستان قطيفة نبيتي','قطيفة مضلّعة بجيوب، طوله تحت الركبة.',890,null,410,array['sample/c-velvet.webp']::text[],false,array['نبيتي','زيتي']::text[],array['M','L','XL']::text[],array[4, 4, 2]),
  (12,'طرح وإيشاربات','طرحة شيفون وردي','شيفون ناعم مابيزحلقش، مقاس 75 في 190 سم.',145,null,55,array['sample/c-scarf.webp']::text[],false,array['وردي','أوف وايت','بيج']::text[],array['']::text[],array[20]),
  (13,'أساور','غوايش دهبي','طقم غوايش بيتلبس سوا أو كل واحدة لوحدها.',280,null,95,array['sample/c-bangles.webp','sample/c-bangles-2.webp']::text[],false,array['دهبي']::text[],array['']::text[],array[7]),
  (14,'حلقان','حلق قمر','هلال مطلي دهب بفص زيركون، خفيف على الودن طول اليوم.',190,240,60,array['sample/c-crescent.webp','sample/c-crescent-2.webp']::text[],false,array['دهبي','فضي']::text[],array['']::text[],array[11]),
  (15,'بلوزات وتيشرتات','قميص أبيض كلاسيك','قطن بقصّة مريحة، بيتلبس جوه أو بره البنطلون.',520,null,230,array['sample/c-shirt.webp']::text[],false,array['أبيض']::text[],array['S','M','L']::text[],array[5, 6, 3]),
  (16,'ميك أب','روج مات روز','لون روز طبيعي بثبات طويل.',210,null,85,array['sample/c-lipstick.webp']::text[],false,array['روز']::text[],array['']::text[],array[14]),
  (17,'ميك أب','طقم روج وبودرة','تلات درجات روج وبودرة مضغوطة بمراية في طقم واحد.',650,790,310,array['sample/c-makeup.webp']::text[],false,array['']::text[],array['']::text[],array[5]),
  (18,'نضارات','نضارة شمس دايرة','إطار معدن رفيع وعدسة خضرا.',330,null,120,array['sample/c-sunglasses.webp']::text[],false,array['دهبي']::text[],array['']::text[],array[8]),
  (19,'خواتم','خاتم سوليتير','فص زيركون كبير بإطار فصوص، وفصوص على الدبلة.',470,null,180,array['sample/c-solitaire.webp']::text[],false,array['فضي']::text[],array['6','7','8']::text[],array[2, 0, 3]),
  (20,'أساور','أسورة سلسلة','سلسلة حلقات بقفل محكم.',260,null,90,array['sample/c-chain.webp','sample/c-chain-2.webp']::text[],false,array['دهبي']::text[],array['']::text[],array[2]),
  (21,'بلوزات وتيشرتات','بونشو كروشيه','شغل كروشيه بشراشيب، مقاس واحد.',480,null,210,array['sample/c-poncho.webp','sample/c-poncho-2.webp']::text[],false,array['أوف وايت']::text[],array['']::text[],array[6]),
  (22,'كعب','كعب مشجّر','قماش مشجّر بكعب 10 سم.',820,950,390,array['sample/c-floral.webp']::text[],false,array['أزرق']::text[],array['37','38','39']::text[],array[1, 3, 2])
), p as (
  insert into public.store_products (category_id, name, description, price, compare_at_price, images, featured, sample, created_at)
  select c.id, s.name, s.description, s.price, s.before::numeric, s.images, s.featured, true, now() - (case s.n when 2 then 0 else s.n end) * interval '5 hours'
  from s join public.product_categories c on c.name = s.category
  returning id, name
), k as (
  insert into public.product_costs (product_id, cost) select p.id, s.cost from p join s using (name)
)
insert into public.product_variants (product_id, color, size, stock, sort)
select p.id, co.v, si.v, s.stock[si.i], row_number() over (partition by p.id order by co.i, si.i)
from p join s using (name), unnest(s.colors) with ordinality co(v, i), unnest(s.sizes) with ordinality si(v, i);
