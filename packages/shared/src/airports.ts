export type Airport = { iata: string; name: string; city: string; lat: number; lon: number };

/**
 * 한글 공항 표. 서버와 웹이 같이 씀.
 * - 웹: 따라가기 착륙 화면의 "어디에 내렸는지"(좌표로 가장 가까운 공항), 예상 노선의 한글 도시 이름
 * - 서버: 예상 노선에 이 표에 없는 공항이 나오면 세어 둠(`/stats/missing-airports`). 자주 나오는 공항부터 추가
 * 외부 역지오코딩 서비스에 좌표를 보내지 않으려고 직접 가지고 있음.
 * city는 화면에 보이는 짧은 이름. 외래어 표기법을 따르되 한국에서 흔히 쓰는 이름을 먼저 씀.
 * 공항을 도시 이름보다 공항 이름으로 부르는 경우는 "공항 이름(도시)"로 씀(예: 김포(서울), 이타미(오사카). 2026-12-01 사용자 결정).
 * 좌표는 공항 기준점, 오차 1km 안팎
 */
export const AIRPORTS: Airport[] = [
  // 국내
  { iata: 'ICN', name: '인천국제공항', city: '인천', lat: 37.4602, lon: 126.4407 },
  { iata: 'GMP', name: '김포국제공항', city: '김포(서울)', lat: 37.5583, lon: 126.7906 },
  { iata: 'CJU', name: '제주국제공항', city: '제주', lat: 33.5113, lon: 126.493 },
  { iata: 'PUS', name: '김해국제공항', city: '부산', lat: 35.1795, lon: 128.9382 },
  { iata: 'TAE', name: '대구국제공항', city: '대구', lat: 35.8941, lon: 128.6589 },
  { iata: 'CJJ', name: '청주국제공항', city: '청주', lat: 36.7166, lon: 127.4991 },
  { iata: 'KWJ', name: '광주공항', city: '광주', lat: 35.1264, lon: 126.8089 },
  { iata: 'MWX', name: '무안국제공항', city: '무안', lat: 34.9914, lon: 126.3828 },
  { iata: 'RSU', name: '여수공항', city: '여수', lat: 34.8423, lon: 127.6169 },
  { iata: 'USN', name: '울산공항', city: '울산', lat: 35.5935, lon: 129.3518 },
  { iata: 'KPO', name: '포항경주공항', city: '포항', lat: 35.9879, lon: 129.4204 },
  { iata: 'HIN', name: '사천공항', city: '사천', lat: 35.0886, lon: 128.0703 },
  { iata: 'YNY', name: '양양국제공항', city: '양양', lat: 38.0613, lon: 128.6692 },
  { iata: 'WJU', name: '원주공항', city: '원주', lat: 37.4381, lon: 127.9604 },
  { iata: 'KUV', name: '군산공항', city: '군산', lat: 35.9038, lon: 126.6158 },
  // 일본
  { iata: 'NRT', name: '나리타국제공항', city: '나리타(도쿄)', lat: 35.772, lon: 140.3929 },
  { iata: 'HND', name: '하네다공항', city: '하네다(도쿄)', lat: 35.5494, lon: 139.7798 },
  { iata: 'KIX', name: '간사이국제공항', city: '오사카', lat: 34.4347, lon: 135.244 },
  { iata: 'FUK', name: '후쿠오카공항', city: '후쿠오카', lat: 33.5859, lon: 130.451 },
  { iata: 'NGO', name: '주부국제공항', city: '나고야', lat: 34.8584, lon: 136.8054 },
  { iata: 'CTS', name: '신치토세공항', city: '삿포로', lat: 42.7752, lon: 141.6923 },
  { iata: 'OKA', name: '나하공항', city: '오키나와', lat: 26.1958, lon: 127.6459 },
  // 중국, 홍콩, 대만
  { iata: 'PEK', name: '베이징 서우두국제공항', city: '서우두(베이징)', lat: 40.0801, lon: 116.5846 },
  { iata: 'PKX', name: '베이징 다싱국제공항', city: '다싱(베이징)', lat: 39.5098, lon: 116.4105 },
  { iata: 'PVG', name: '상하이 푸둥국제공항', city: '푸둥(상하이)', lat: 31.1443, lon: 121.8083 },
  { iata: 'SHA', name: '상하이 훙차오국제공항', city: '훙차오(상하이)', lat: 31.1979, lon: 121.3363 },
  { iata: 'TAO', name: '칭다오 자오둥국제공항', city: '칭다오', lat: 36.3619, lon: 120.0883 },
  { iata: 'CAN', name: '광저우 바이윈국제공항', city: '광저우', lat: 23.3924, lon: 113.2988 },
  { iata: 'HKG', name: '홍콩국제공항', city: '홍콩', lat: 22.308, lon: 113.9185 },
  { iata: 'TPE', name: '타오위안국제공항', city: '타이베이', lat: 25.0797, lon: 121.2342 },
  // 동남아, 러시아
  { iata: 'MNL', name: '니노이 아키노 국제공항', city: '마닐라', lat: 14.5086, lon: 121.0194 },
  { iata: 'BKK', name: '수완나품국제공항', city: '방콕', lat: 13.69, lon: 100.7501 },
  { iata: 'SIN', name: '창이국제공항', city: '싱가포르', lat: 1.3644, lon: 103.9915 },
  { iata: 'DAD', name: '다낭국제공항', city: '다낭', lat: 16.0439, lon: 108.1994 },
  { iata: 'HAN', name: '노이바이국제공항', city: '하노이', lat: 21.2212, lon: 105.8072 },
  { iata: 'SGN', name: '떤선녓국제공항', city: '호찌민', lat: 10.8188, lon: 106.6519 },
  { iata: 'VVO', name: '블라디보스토크국제공항', city: '블라디보스토크', lat: 43.399, lon: 132.148 },
  // 2026-12-01 예상 노선용으로 추가 (한국 공항 취항지, 한반도 상공을 지나는 노선 끝점, 실제로 영어로 보였던 공항)
  // 일본
  { iata: 'UKB', name: '고베공항', city: '고베', lat: 34.6328, lon: 135.2239 },
  { iata: 'ITM', name: '오사카국제공항(이타미)', city: '이타미(오사카)', lat: 34.7855, lon: 135.4382 },
  { iata: 'KOJ', name: '가고시마공항', city: '가고시마', lat: 31.8034, lon: 130.7194 },
  { iata: 'KMJ', name: '구마모토공항', city: '구마모토', lat: 32.8373, lon: 130.8551 },
  { iata: 'NGS', name: '나가사키공항', city: '나가사키', lat: 32.9169, lon: 129.9136 },
  { iata: 'OIT', name: '오이타공항', city: '오이타', lat: 33.4794, lon: 131.7372 },
  { iata: 'HIJ', name: '히로시마공항', city: '히로시마', lat: 34.4361, lon: 132.9194 },
  { iata: 'TAK', name: '다카마쓰공항', city: '다카마쓰', lat: 34.2142, lon: 134.0156 },
  { iata: 'MYJ', name: '마쓰야마공항', city: '마쓰야마', lat: 33.8272, lon: 132.6997 },
  { iata: 'SDJ', name: '센다이공항', city: '센다이', lat: 38.1397, lon: 140.9169 },
  { iata: 'KKJ', name: '기타큐슈공항', city: '기타큐슈', lat: 33.8459, lon: 131.0349 },
  { iata: 'KIJ', name: '니가타공항', city: '니가타', lat: 37.9559, lon: 139.1207 },
  // 중국, 대만, 마카오
  { iata: 'DLC', name: '다롄 저우수이쯔국제공항', city: '다롄', lat: 38.9657, lon: 121.5386 },
  { iata: 'SHE', name: '선양 타오셴국제공항', city: '선양', lat: 41.6398, lon: 123.4834 },
  { iata: 'YNJ', name: '옌지 차오양촨국제공항', city: '옌지', lat: 42.8828, lon: 129.4513 },
  { iata: 'HRB', name: '하얼빈 타이핑국제공항', city: '하얼빈', lat: 45.6234, lon: 126.2503 },
  { iata: 'CGQ', name: '창춘 룽자국제공항', city: '창춘', lat: 43.9962, lon: 125.685 },
  { iata: 'TNA', name: '지난 야오창국제공항', city: '지난', lat: 36.8572, lon: 117.216 },
  { iata: 'YNT', name: '옌타이 펑라이국제공항', city: '옌타이', lat: 37.6572, lon: 120.9872 },
  { iata: 'WEH', name: '웨이하이 다수이보국제공항', city: '웨이하이', lat: 37.1871, lon: 122.229 },
  { iata: 'TSN', name: '톈진 빈하이국제공항', city: '톈진', lat: 39.1244, lon: 117.3462 },
  { iata: 'NKG', name: '난징 루커우국제공항', city: '난징', lat: 31.742, lon: 118.862 },
  { iata: 'HGH', name: '항저우 샤오산국제공항', city: '항저우', lat: 30.2295, lon: 120.4344 },
  { iata: 'WUH', name: '우한 톈허국제공항', city: '우한', lat: 30.7838, lon: 114.2081 },
  { iata: 'CTU', name: '청두 솽류국제공항', city: '청두', lat: 30.5785, lon: 103.9471 },
  { iata: 'TFU', name: '청두 톈푸국제공항', city: '톈푸(청두)', lat: 30.3125, lon: 104.4411 },
  { iata: 'CKG', name: '충칭 장베이국제공항', city: '충칭', lat: 29.7192, lon: 106.6417 },
  { iata: 'XIY', name: '시안 셴양국제공항', city: '시안', lat: 34.4471, lon: 108.7516 },
  { iata: 'SZX', name: '선전 바오안국제공항', city: '선전', lat: 22.6393, lon: 113.8107 },
  { iata: 'XMN', name: '샤먼 가오치국제공항', city: '샤먼', lat: 24.544, lon: 118.1278 },
  { iata: 'MFM', name: '마카오국제공항', city: '마카오', lat: 22.1496, lon: 113.592 },
  { iata: 'KHH', name: '가오슝국제공항', city: '가오슝', lat: 22.5771, lon: 120.35 },
  // 동남아, 몽골, 남아시아
  { iata: 'CEB', name: '막탄 세부국제공항', city: '세부', lat: 10.3075, lon: 123.9794 },
  { iata: 'CRK', name: '클라크국제공항', city: '클라크', lat: 15.1859, lon: 120.5603 },
  { iata: 'KLO', name: '칼리보국제공항', city: '칼리보', lat: 11.6794, lon: 122.3763 },
  { iata: 'KUL', name: '쿠알라룸푸르국제공항', city: '쿠알라룸푸르', lat: 2.7456, lon: 101.7099 },
  { iata: 'BKI', name: '코타키나발루국제공항', city: '코타키나발루', lat: 5.9372, lon: 116.0511 },
  { iata: 'CGK', name: '수카르노하타국제공항', city: '자카르타', lat: -6.1256, lon: 106.6559 },
  { iata: 'DPS', name: '응우라라이국제공항', city: '발리', lat: -8.7482, lon: 115.1672 },
  { iata: 'HKT', name: '푸껫국제공항', city: '푸껫', lat: 8.1132, lon: 98.3169 },
  { iata: 'CNX', name: '치앙마이국제공항', city: '치앙마이', lat: 18.7668, lon: 98.9626 },
  { iata: 'CXR', name: '깜라인국제공항', city: '나트랑', lat: 11.9982, lon: 109.2194 },
  { iata: 'PQC', name: '푸꾸옥국제공항', city: '푸꾸옥', lat: 10.1698, lon: 103.9931 },
  { iata: 'UBN', name: '칭기스칸국제공항', city: '울란바토르', lat: 47.6467, lon: 106.8197 },
  { iata: 'DEL', name: '인디라 간디 국제공항', city: '델리', lat: 28.5562, lon: 77.1 },
  // 러시아, 중앙아시아
  { iata: 'KHV', name: '하바롭스크 노비국제공항', city: '하바롭스크', lat: 48.528, lon: 135.1883 },
  { iata: 'TAS', name: '타슈켄트국제공항', city: '타슈켄트', lat: 41.2579, lon: 69.2812 },
  { iata: 'ALA', name: '알마티국제공항', city: '알마티', lat: 43.3521, lon: 77.0405 },
  // 대양주
  { iata: 'GUM', name: '괌 국제공항', city: '괌', lat: 13.4834, lon: 144.796 },
  { iata: 'SPN', name: '사이판국제공항', city: '사이판', lat: 15.119, lon: 145.729 },
  { iata: 'SYD', name: '시드니 킹스퍼드 스미스 공항', city: '시드니', lat: -33.9461, lon: 151.1772 },
  { iata: 'MEL', name: '멜버른공항', city: '멜버른', lat: -37.6733, lon: 144.8433 },
  { iata: 'BNE', name: '브리즈번공항', city: '브리즈번', lat: -27.3842, lon: 153.1175 },
  { iata: 'AKL', name: '오클랜드공항', city: '오클랜드', lat: -37.0082, lon: 174.785 },
  { iata: 'HNL', name: '대니얼 K. 이노우에 국제공항', city: '호놀룰루', lat: 21.3187, lon: -157.9225 },
  // 미주
  { iata: 'LAX', name: '로스앤젤레스국제공항', city: '로스앤젤레스', lat: 33.9416, lon: -118.4085 },
  { iata: 'SFO', name: '샌프란시스코국제공항', city: '샌프란시스코', lat: 37.6213, lon: -122.379 },
  { iata: 'SEA', name: '시애틀 터코마 국제공항', city: '시애틀', lat: 47.4502, lon: -122.3088 },
  { iata: 'YVR', name: '밴쿠버국제공항', city: '밴쿠버', lat: 49.1947, lon: -123.1792 },
  { iata: 'ANC', name: '테드 스티븐스 앵커리지 국제공항', city: '앵커리지', lat: 61.1743, lon: -149.9963 },
  { iata: 'JFK', name: '존 F. 케네디 국제공항', city: '뉴욕', lat: 40.6413, lon: -73.7781 },
  { iata: 'ORD', name: '오헤어국제공항', city: '시카고', lat: 41.9742, lon: -87.9073 },
  { iata: 'ATL', name: '하츠필드 잭슨 애틀랜타 국제공항', city: '애틀랜타', lat: 33.6407, lon: -84.4277 },
  { iata: 'DFW', name: '댈러스 포트워스 국제공항', city: '댈러스', lat: 32.8998, lon: -97.0403 },
  { iata: 'IAD', name: '워싱턴 덜레스 국제공항', city: '워싱턴', lat: 38.9531, lon: -77.4565 },
  { iata: 'YYZ', name: '토론토 피어슨 국제공항', city: '토론토', lat: 43.6777, lon: -79.6248 },
  // 유럽, 중동
  { iata: 'LHR', name: '히스로공항', city: '런던', lat: 51.47, lon: -0.4543 },
  { iata: 'CDG', name: '샤를 드골 공항', city: '파리', lat: 49.0097, lon: 2.5479 },
  { iata: 'FRA', name: '프랑크푸르트공항', city: '프랑크푸르트', lat: 50.0379, lon: 8.5622 },
  { iata: 'AMS', name: '스히폴공항', city: '암스테르담', lat: 52.3105, lon: 4.7683 },
  { iata: 'IST', name: '이스탄불공항', city: '이스탄불', lat: 41.2753, lon: 28.7519 },
  { iata: 'DXB', name: '두바이국제공항', city: '두바이', lat: 25.2532, lon: 55.3657 },
  { iata: 'AUH', name: '자이드국제공항', city: '아부다비', lat: 24.433, lon: 54.6511 },
  { iata: 'DOH', name: '하마드국제공항', city: '도하', lat: 25.2731, lon: 51.6081 },
];

const byIata = new Map(AIRPORTS.map((a) => [a.iata, a]));

/** IATA 코드로 표의 공항 찾기 */
export const findAirport = (iata: string | undefined): Airport | undefined =>
  iata ? byIata.get(iata) : undefined;
