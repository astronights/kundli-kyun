/** Birth places, grouped by time zone, as name|latitude|longitude. Add more towns here. */
const PLACES: Record<string, string> = {
  'Asia/Kolkata': 'Agra|27.18|78.01;Ahmedabad|23.02|72.57;Ajmer|26.45|74.64;Aligarh|27.88|78.08;Amravati|20.93|77.75;Amritsar|31.63|74.87;Asansol|23.68|86.95;Aurangabad|19.88|75.34;Bareilly|28.37|79.43;Belagavi|15.85|74.5;Bengaluru|12.97|77.59;Bhavnagar|21.76|72.15;Bhopal|23.26|77.41;Bhubaneswar|20.3|85.82;Bikaner|28.02|73.31;Chandigarh|30.73|76.78;Chennai|13.08|80.27;Coimbatore|11.02|76.96;Cuttack|20.46|85.88;Dehradun|30.32|78.03;Delhi|28.61|77.21;Dhanbad|23.8|86.43;Durgapur|23.52|87.31;Faridabad|28.41|77.31;Gaya|24.8|85|;Ghaziabad|28.67|77.45;Goa (Panaji)|15.49|73.83;Gorakhpur|26.76|83.37;Guntur|16.31|80.44;Gurugram|28.46|77.03;Guwahati|26.14|91.74;Gwalior|26.22|78.18;Haridwar|29.95|78.16;Hubballi|15.36|75.12;Hyderabad|17.39|78.49;Imphal|24.82|93.94;Indore|22.72|75.86;Jabalpur|23.18|79.99;Jaipur|26.91|75.79;Jalandhar|31.33|75.58;Jammu|32.73|74.86;Jamnagar|22.47|70.06;Jamshedpur|22.8|86.2;Jhansi|25.45|78.57;Jodhpur|26.24|73.02;Kanpur|26.45|80.33;Kochi|9.93|76.27;Kolhapur|16.7|74.24;Kolkata|22.57|88.36;Kota|25.21|75.86;Kozhikode|11.26|75.78;Lucknow|26.85|80.95;Ludhiana|30.9|75.86;Madurai|9.93|78.12;Mangaluru|12.91|74.86;Mathura|27.49|77.67;Meerut|28.98|77.71;Moradabad|28.84|78.77;Mumbai|19.08|72.88;Muzaffarpur|26.12|85.36;Mysuru|12.3|76.64;Nagpur|21.15|79.09;Nashik|20|73.79;Noida|28.54|77.39;Patiala|30.34|76.39;Patna|25.59|85.14;Prayagraj|25.44|81.85;Puducherry|11.94|79.81;Pune|18.52|73.86;Raipur|21.25|81.63;Rajkot|22.3|70.8;Ranchi|23.34|85.31;Rohtak|28.9|76.61;Salem|11.66|78.15;Shillong|25.58|91.89;Shimla|31.1|77.17;Siliguri|26.73|88.4;Solapur|17.66|75.91;Srinagar|34.08|74.8;Surat|21.17|72.83;Thane|19.22|72.98;Thiruvananthapuram|8.52|76.94;Thrissur|10.53|76.21;Tiruchirappalli|10.79|78.7;Tirupati|13.63|79.42;Udaipur|24.59|73.71;Ujjain|23.18|75.78;Vadodara|22.31|73.18;Varanasi|25.32|82.97;Vijayawada|16.51|80.65;Visakhapatnam|17.69|83.22;Warangal|17.97|79.59',
  'Asia/Singapore': 'Singapore|1.35|103.82',
  'Asia/Kuala_Lumpur': 'Kuala Lumpur|3.14|101.69;Penang|5.41|100.33;Johor Bahru|1.49|103.74',
  'Asia/Dubai': 'Dubai|25.2|55.27;Abu Dhabi|24.45|54.38;Sharjah|25.35|55.41;Muscat|23.59|58.41',
  'Asia/Riyadh': 'Riyadh|24.71|46.68;Jeddah|21.49|39.19;Dammam|26.43|50.1;Kuwait City|29.38|47.98',
  'Asia/Qatar': 'Doha|25.29|51.53;Manama|26.23|50.59',
  'Asia/Kathmandu': 'Kathmandu|27.72|85.32;Pokhara|28.21|83.99',
  'Asia/Dhaka': 'Dhaka|23.81|90.41;Chittagong|22.36|91.78',
  'Asia/Colombo': 'Colombo|6.93|79.86;Jaffna|9.66|80.02',
  'Asia/Karachi': 'Karachi|24.86|67.01;Lahore|31.55|74.34',
  'Asia/Hong_Kong': 'Hong Kong|22.32|114.17',
  'Asia/Bangkok': 'Bangkok|13.76|100.5',
  'Asia/Jakarta': 'Jakarta|-6.21|106.85',
  'Asia/Tokyo': 'Tokyo|35.68|139.69',
  'Europe/London': 'London|51.51|-0.13;Birmingham, UK|52.49|-1.9;Leicester|52.64|-1.13;Manchester|53.48|-2.24',
  'Europe/Dublin': 'Dublin|53.35|-6.26',
  'Europe/Berlin': 'Berlin|52.52|13.4;Frankfurt|50.11|8.68;Munich|48.14|11.58',
  'Europe/Paris': 'Paris|48.86|2.35',
  'Europe/Amsterdam': 'Amsterdam|52.37|4.9',
  'America/New_York': 'New York|40.71|-74.01;Edison, New Jersey|40.52|-74.41;Boston|42.36|-71.06;Philadelphia|39.95|-75.17;Washington DC|38.91|-77.04;Atlanta|33.75|-84.39;Miami|25.76|-80.19',
  'America/Detroit': 'Detroit|42.33|-83.05',
  'America/Chicago': 'Chicago|41.88|-87.63;Houston|29.76|-95.37;Dallas|32.78|-96.8;Austin|30.27|-97.74',
  'America/Denver': 'Denver|39.74|-104.99',
  'America/Phoenix': 'Phoenix|33.45|-112.07',
  'America/Los_Angeles': 'Los Angeles|34.05|-118.24;San Francisco|37.77|-122.42;San Jose, California|37.34|-121.89;Seattle|47.61|-122.33',
  'America/Toronto': 'Toronto|43.65|-79.38;Brampton|43.73|-79.76',
  'America/Vancouver': 'Vancouver|49.28|-123.12;Surrey, Canada|49.19|-122.85',
  'America/Edmonton': 'Calgary|51.05|-114.07;Edmonton|53.55|-113.49',
  'Australia/Sydney': 'Sydney|-33.87|151.21',
  'Australia/Melbourne': 'Melbourne|-37.81|144.96',
  'Australia/Perth': 'Perth|-31.95|115.86',
  'Australia/Brisbane': 'Brisbane|-27.47|153.03',
  'Pacific/Auckland': 'Auckland|-36.85|174.76',
  'Pacific/Fiji': 'Suva|-18.12|178.45',
  'Africa/Nairobi': 'Nairobi|-1.29|36.82',
  'Africa/Johannesburg': 'Johannesburg|-26.2|28.05;Durban|-29.86|31.02',
  'Indian/Mauritius': 'Port Louis|-20.16|57.5',
};

/** Other names people type, and the entry each one means. */
const ALSO_KNOWN_AS: Record<string, string> = {
  'Bombay': 'Mumbai',
  'Bangalore': 'Bengaluru',
  'Calcutta': 'Kolkata',
  'Madras': 'Chennai',
  'Mysore': 'Mysuru',
  'Mangalore': 'Mangaluru',
  'Baroda': 'Vadodara',
  'Allahabad': 'Prayagraj',
  'Gurgaon': 'Gurugram',
  'Cochin': 'Kochi',
  'Calicut': 'Kozhikode',
  'Trivandrum': 'Thiruvananthapuram',
  'Pondicherry': 'Puducherry',
  'Vizag': 'Visakhapatnam',
  'Banaras': 'Varanasi',
  'New Delhi': 'Delhi',
  'Trichy': 'Tiruchirappalli',
  'Hubli': 'Hubballi',
  'Belgaum': 'Belagavi',
  'Poona': 'Pune',
  'Panaji': 'Goa (Panaji)',
  'Goa': 'Goa (Panaji)',
};

export interface City { name: string; latitude: number; longitude: number; timeZone: string }

const LISTED: City[] = Object.entries(PLACES).flatMap(([timeZone, list]) =>
  list.split(';').map((entry) => {
    const [name = '', latitude, longitude] = entry.split('|');
    return { name, latitude: Number(latitude), longitude: Number(longitude), timeZone };
  }));
const BY_NAME = new Map(LISTED.map((c) => [c.name.toLowerCase(), c]));
for (const [alias, name] of Object.entries(ALSO_KNOWN_AS)) BY_NAME.set(alias.toLowerCase(), BY_NAME.get(name.toLowerCase())!);

/** Everything worth suggesting while someone types. */
export const CITY_NAMES: string[] = [...LISTED.map((c) => c.name), ...Object.keys(ALSO_KNOWN_AS)].sort((a, b) => a.localeCompare(b));
export const findCity = (name: string): City | undefined => BY_NAME.get(name.trim().toLowerCase());
