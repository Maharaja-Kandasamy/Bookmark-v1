/* Picker Bookmark v1 — self-contained GSRS duplicate assistant */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PickerDuplicateEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const suffixes = new Map([
    ['street', 'st'], ['st', 'st'], ['road', 'rd'], ['rd', 'rd'],
    ['avenue', 'ave'], ['ave', 'ave'], ['boulevard', 'blvd'], ['blvd', 'blvd'],
    ['drive', 'dr'], ['dr', 'dr'], ['lane', 'ln'], ['ln', 'ln'],
    ['highway', 'hwy'], ['hwy', 'hwy'], ['route', 'rte'], ['rte', 'rte'], ['rt', 'rte'],
    ['west', 'w'], ['east', 'e'], ['north', 'n'], ['south', 's']
  ]);

  const cleanText = value => String(value ?? '').trim().replace(/\s+/g, ' ');
  const normalizeWords = value => cleanText(value).toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function standaloneBuilding(value) {
    const match=/^(?:building|bldg)[.\s:#-]*(?:(?:no\.?|number)\s*)?(\d+[a-z]?(?:-\d+[a-z]?)?)[.\s]*$/i.exec(cleanText(value));
    return match?match[1].toLowerCase():'';
  }
  function hyphenatedDoor(value) {
    const text=cleanText(value).replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g,'-');
    const match=/^(\d+)\s*-\s*(\d+)(?:\s+([a-z])(?=\s+[a-z]{2,}))?(?:\s+(.+))?$/i.exec(text);
    if(!match)return null;
    const unit=match[3] && !/^[nsew]$/i.test(match[3])?match[3]:'';
    return {door:match[1]+'-'+match[2],unit,street:((match[3] && !unit?match[3]+' ':'')+(match[4] || '')).trim()};
  }
  function splitAddress(value) {
    const composite=hyphenatedDoor(value);
    const text = composite?.unit ? composite.door+' '+composite.street : cleanText(value);
    const building=standaloneBuilding(text);
    if(building)return {base:'building '+building,unitKey:''};
    const unit = /(?:#|\b(?:suite|ste|unit|apt|apartment|room|rm|floor|fl(?![.\s:#-]*(?:rout|route|rt|rte|hwy|highway|road|rd|sr|cr)[.\s-]*\d)|building|bldg)\b[.\s:#-]*)\s*([a-z0-9]+(?:-[a-z0-9]+)?)/i.exec(text);
    const base = (unit ? text.slice(0, unit.index) : text).trim();
    return { base, unitKey: composite?.unit ? normalizeWords(composite.unit) : unit ? normalizeWords(unit[1]) : '' };
  }
  const normalizeAddress = value => normalizeWords(splitAddress(value).base).split(' ')
    .filter(Boolean).map(token => suffixes.get(token) || token).join(' ').trim();
  const addressNoise = new Set('street st road rd avenue ave av boulevard blvd drive dr lane ln highway hwy route rte court ct circle cir place pl terrace ter parkway pkwy way trail trl square sq expressway expy junction jct mount mt mountain mtn fort ft saint us west w east e north n south s northeast ne northwest nw southeast se southwest sw'.split(' '));
  function inferStoreNumber(value) {
    const numbers = [...new Set([...cleanText(value).matchAll(/#\s*(\d+)(?![\da-z-])/gi)].map(match => match[1]))];
    return numbers.length === 1 ? numbers[0] : '';
  }
  const withoutBannerStoreNumber = value => cleanText(value).replace(/#\s*\d+(?![\da-z-])/gi, ' ');
  // Explicit brand aliases: never rewrite bare 711 or numbers inside other tokens.
  const brandSeparator = '[\\s._/\\\\&+\\u2010-\\u2015\\u2212\\uFE58\\uFE63\\uFF0D-]';
  const sevenElevenPattern = new RegExp('(^|[^a-z0-9])(?:7'+brandSeparator+'+11|7'+brandSeparator+'*eleven|seven'+brandSeparator+'*(?:eleven|11))(?=$|[^a-z0-9])','gi');
  const canonicalBanner = value => cleanText(value).replace(sevenElevenPattern, '$1'+'7 eleven');
  const normalizeBanner = value => normalizeWords(canonicalBanner(withoutBannerStoreNumber(value)).replace(/([a-z0-9])['\u2019]s\b/gi, '$1s'))
    .replace(/\b(?:l\s+l\s+c|l\s+t\s+d|i\s+n\s+c)\b/g, ' ')
    .replace(/\b([a-z0-9]+)\s+s\b/g, '$1s')
    .split(' ').filter(word => word && !['limited','ltd','inc','incorporated','llc','llp','plc','corp','corporation','co','company'].includes(word)).join(' ');

  // User-supplied vocabulary is comparison evidence, never an automatic identity.
  const bannerAbbreviations = [
    ['aafes','army air force exchange services'],['bdi','bulk data importer'],['billetins','military lodging'],
    ['bpoe','benevolent protective order of elks'],['bw3','buffalo wild wings'],['byob','bring your own booze','bring your own bottle'],
    ['cid','client information delivery'],['deca','defense commissary agency'],['dpv','delivery point validation'],
    ['dso','date of store opening'],['dsw','data specialist workbench'],['fmi','food marketing institute'],
    ['foe','fraternal order of eagles'],['fop','fraternal order of police'],['fte','full time employee'],
    ['hbc','health and beauty care'],['hq','headquarters'],['iga','independent grocers alliance'],
    ['ipc','information processing center'],['irt','immediate reports to'],['koa','kampgrounds of america'],
    ['koc','knights of columbus'],['mfr','mark for review'],['msw','matching specialist workbench'],
    ['nacds','national association of chain and drug stores'],['nacs','national association of convenience stores'],
    ['nexcom','navy exchange service command'],['nga','national grocery association'],['ogrds','one global reference data system'],
    ['otc','over the counter'],['otm','one to many'],['ouf','outlet updated frequency'],['phm','potential historical match'],
    ['plu','price look ups'],['pos','point of sale'],['px','army exchange'],['qc','quality check','quality control'],
    ['rv','recreational vehicle'],['rx','prescription'],['sla','service level agreement'],
    ['sop','standard operating procedure','standard operating proceedure'],['sow','statement of work'],
    ['tdo','trade dimensions operation'],['usps','united states postal services','united states postal service'],
    ['vfw','veterans of foreign wars'],['vss','verified store status source'],['al','american legion']
  ];
  function abbreviationBannerKey(value) {
    let text=' '+normalizeBanner(value).replace(/\band\b/g,' ').replace(/\s+/g,' ')+' ';
    for(const [short,...phrases] of bannerAbbreviations){
      for(const phrase of phrases){
        const normalized=normalizeBanner(phrase).replace(/\band\b/g,' ').replace(/\s+/g,' ').trim();
        text=text.split(' '+normalized+' ').join(' '+short+' ');
      }
    }
    return text.trim().replace(/\s+/g,' ');
  }
  const digits = value => String(value || '').replace(/\D/g, '');

  function normalizePostal(value) {
    const text = String(value ?? '').trim().replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-').replace(/\s*-\s*/g, '-');
    if (/^\d{1,5}$/.test(text)) return text.padStart(5, '0');
    const extended = text.match(/^(\d{1,5})-(\d{4})$/);
    if (extended) return `${extended[1].padStart(5, '0')}-${extended[2]}`;
    if (/^\d{6,9}$/.test(text)) {
      const full = text.padStart(9, '0');
      return `${full.slice(0, 5)}-${full.slice(5)}`;
    }
    return '';
  }

  function normalizeZip(value) {
    return normalizePostal(value).slice(0, 5);
  }

  function createZip3(value) {
    const zip = normalizeZip(value);
    return zip ? `${zip.slice(0, 3)}*` : '';
  }

  const highwayStates = [
    ['alabama','al'],['alaska','ak'],['arizona','az'],['arkansas','ar'],['california','ca'],
    ['colorado','co'],['connecticut','ct'],['delaware','de'],['florida','fl'],['georgia','ga'],
    ['hawaii','hi'],['idaho','id'],['illinois','il'],['indiana','in'],['iowa','ia'],
    ['kansas','ks'],['kentucky','ky'],['louisiana','la'],['maine','me'],['maryland','md'],
    ['massachusetts','ma'],['michigan','mi'],['minnesota','mn'],['mississippi','ms'],['missouri','mo'],
    ['montana','mt'],['nebraska','ne'],['nevada','nv'],['new hampshire','nh'],['new jersey','nj'],
    ['new mexico','nm'],['new york','ny'],['north carolina','nc'],['north dakota','nd'],['ohio','oh'],
    ['oklahoma','ok'],['oregon','or'],['pennsylvania','pa'],['rhode island','ri'],['south carolina','sc'],
    ['south dakota','sd'],['tennessee','tn'],['texas','tx'],['utah','ut'],['vermont','vt'],
    ['virginia','va'],['washington','wa'],['west virginia','wv'],['wisconsin','wi'],['wyoming','wy'],
    ['district of columbia','dc']
  ];
  const highwayStatePattern = highwayStates.flatMap(([name,code]) => [name,code,code.split('').join(' ')]).sort((a,b)=>b.length-a.length).join('|');
  const highwayPrefixPattern = `(?:${highwayStatePattern}|us|state|county|co|north|south|east|west|n|s|e|w)`;
  const numberedRoutePattern = new RegExp(`^(?:(\\d+[a-z]?)\\s+)?(?:${highwayPrefixPattern}\\s+)*(?:rout|route|rt|rte|hwy|highway|road|rd|sr|cr|interstate|i|us|${highwayStatePattern})\\s*(?:(?:us|${highwayStatePattern})\\s+)?(\\d+[a-z]?)\\b`);

  function addressSearchText(value) {
    const text=cleanText(value)
      .replace(/\b(street|st|road|rd|avenue|ave|boulevard|blvd|drive|dr|lane|ln)(?=\d+(?:st|nd|rd|th)\s*(?:floor|fl))/gi,'$1 ')
      .replace(/\b(street|st|road|rd|avenue|ave|boulevard|blvd|drive|dr|lane|ln)(?=(?:apt|apartment|suite|ste|unit)\s*[.#-]*\s*\d)/gi,'$1 ');
    const detail=/(?:^|\s)(?:(?:\d+(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|ground|upper|lower)\s*(?:floor|fl)(?=$|[\s\d.,#-])|(?:basement|bsmt|bsmnt|cellar|ground floor|upper level|lower level)\b)(?!\s+(?:street|st|road|rd|avenue|ave|drive|dr|lane|ln)\b)/i.exec(text);
    return detail && detail.index>0 ? text.slice(0,detail.index).trim() : text;
  }
  function addressSearchParts(value) {
    const base = normalizeWords(splitAddress(addressSearchText(value)).base).replace(/\bu\s+s\b/g, 'us');
    const numberedRoute = numberedRoutePattern.exec(base);
    if (numberedRoute) return {houseNumber: numberedRoute[1] || '', street: [numberedRoute[2]], numberedRoute: true};
    const words = base.split(' ').filter(Boolean);
    const houseIndex = words.findIndex(word => /^\d+[a-z]?$/.test(word));
    const houseNumber = houseIndex >= 0 ? words[houseIndex] : '';
    const street = [];
    const roadTypes = new Set('street st road rd avenue ave av boulevard blvd drive dr lane ln highway hwy route rte court ct circle cir place pl terrace ter parkway pkwy way trail trl square sq expressway expy junction jct'.split(' '));
    for (const word of words.slice(houseIndex >= 0 ? houseIndex + 1 : 0)) {
      if (roadTypes.has(word) && street.length) break;
      if (addressNoise.has(word) || ['county','co'].includes(word) || /^[a-z]$/.test(word)) continue;
      if (/^\d/.test(word) && street.length) break;
      street.push(word);
    }
    return {houseNumber, street};
  }
  function fallbackAddressNumber(value) {
    const text=cleanText(value);
    const locator=/^(?:#|(?:building|bldg|suite|ste|unit|apartment|apt|room|rm|floor|fl|lot|block|site|warehouse|hangar|kiosk|stall|office)[.\s:#-]*)(\d+)\b/i.exec(text);
    if(locator)return locator[1];
    const base=splitAddress(text).base;
    const numbers=[...new Set((base.match(/\d+/g) || text.match(/\d+/g) || []))];
    return numbers.length===1?numbers[0]:'';
  }
  const streetOrdinalWords = new Set('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth hundredth thousandth'.split(' '));
  function searchableStreetWords(street) {
    const tens=new Set('twenty thirty forty fifty sixty seventy eighty ninety'.split(' '));
    return street.filter((word,index)=>!/[0-9]/.test(word) && !streetOrdinalWords.has(word) && !(tens.has(word) && streetOrdinalWords.has(street[index+1])));
  }
  function companyAddressDoor(value) {
    const text=cleanText(value).replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g,'-');
    const marker=/\b(?:incorporated|inc|limited|ltd|llc|llp|plc|corporation|corp|company|holdings)\b|\b(?:l\s*\.\s*l\s*\.\s*c|l\s*\.\s*t\s*\.\s*d)\b|\b(?:owned\s+by|care\s+of|doing\s+business\s+as)\b|\bc\s*\/\s*o\b/i;
    if(!marker.test(text))return null;
    // Preserve existing PO Box, building-only and route-only handling.
    if(/^(?:p\s*\.?\s*o\s*\.?\s*box|post\s+office\s+box|building|bldg|suite|ste|unit|apt)\b/i.test(text))return null;
    const parts=addressSearchParts(text);
    if(parts.numberedRoute && !parts.houseNumber)return null;
    const doorPattern=/\b(\d+(?:\s*-\s*\d+)?[a-z]?)\s+(?:[a-z]+\s+){0,7}(?:street|st|road|rd|avenue|ave|boulevard|blvd|drive|dr|lane|ln|highway|hwy|court|ct|place|pl|way|terrace|ter)\b/gi;
    const matches=[...text.matchAll(doorPattern)].filter(match=>!/(?:suite|ste|unit|apt|apartment|building|bldg|floor|fl|room|rm|box)\s*[.#:-]*\s*$/i.test(text.slice(0,match.index)));
    let door=matches.length===1?matches[0][1]:'';
    if(!door && /^\d+[a-z]?\s/i.test(text))door=parts.houseNumber;
    if(!door){
      const base=splitAddress(text).base;
      const numbers=base.match(/\b\d+(?:-\d+)?[a-z]?\b/gi) || [];
      if(numbers.length===1 && !/\b(?:suite|ste|unit|apt|apartment|building|bldg|floor|fl|room|rm|box)\b/i.test(base))door=numbers[0];
    }
    return door?door.replace(/[a-z]$/i,'').replace(/\s+/g,'').replace(/[^0-9]+/g,'*')+'*':'';
  }
  function addressWildcard(value) {
    const companyDoor=companyAddressDoor(value);
    if(companyDoor!==null)return companyDoor;
    const composite=hyphenatedDoor(value);
    if(composite){
      const {street}=addressSearchParts('1 '+composite.street);
      const words=searchableStreetWords(street).map(word=>word.slice(0,Math.max(1,word.length-2)));
      const door=composite.door.replace(/[^a-z0-9]+/gi,'*');
      return words.length?door+'*'+words.join('*')+'*':'*'+door+'*';
    }
    const box = /^(?:p\s*\.?\s*o\s*\.?\s*box|post\s+office\s+box|pobox)\s*[.:#-]*\s*(\d+)\b/i.exec(cleanText(value));
    if(box)return '*'+box[1]+'*';
    const building=standaloneBuilding(value);
    if(building)return '*'+building.split('-')[0]+'*';
    const {houseNumber,street,numberedRoute} = addressSearchParts(value);
    const letteredHouse = /^(\d+)[a-z]$/i.exec(houseNumber);
    const house = letteredHouse ? letteredHouse[1] : houseNumber ? houseNumber.slice(0, Math.max(1,houseNumber.length-(houseNumber.length>4?2:1))) : '';
    const placeholders=new Set('unknown unavailable invalid unspecified missing none null na not available provided address tbd'.split(' '));
    const usefulStreet=street.some(word=>/[a-z]/i.test(word) && !placeholders.has(word));
    if(!numberedRoute && /^\d/.test(cleanText(value)) && house && street.some(word=>/\d/.test(word)) && !usefulStreet)return '*'+house+'*';
    if(!numberedRoute && (!usefulStreet || (!houseNumber && /\d/.test(cleanText(value))))){
      const number=fallbackAddressNumber(value);
      return number?'*'+number+'*':'';
    }
    if (numberedRoute) return '*'+(house || street[0])+'*';
    const words = searchableStreetWords(street).map(word=>word.slice(0,Math.max(1,word.length-2)));
    if(house && !words.length)return '*'+house+'*';
    return [house,...words].filter(Boolean).join('*')+'*';
  }

  const bannerDescriptors = new Set('store stores cstore cstores convenience pump pumps hotel hotels motel motels dispensary dispensaries shop shops'.split(' '));

  // Remove operational suffix chunks only at explicit separators; keep named businesses intact.
  const bannerMetadataSuffixes = new Set(['fintech','fountain','draft','draught','on premise','on premises','off premise','off premises','eft','pos terminal','payment processing','merchant services']);
  function bannerSearchText(value) {
    const text=canonicalBanner(withoutBannerStoreNumber(value)).replace(/\b(?:store\s+)?status\s*[:=]\s*(?:open|op|closed|close|active|inactive|unverified|duplicate)\b/gi,' ').replace(/<[^>]*>/g,' ')
      .replace(/&(?:[a-z]+|#\d+|#x[a-f0-9]+);/gi,' ')
      .replace(/\b(?:https?:\/\/|www\.)\S+/gi,' ')
      .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g,' ');
    const chunks=text.replace(/\S*\d\S*/g,word=>/^\W*bw3\W*$/i.test(word)?word:' ').split(/\s*[-\u2010-\u2015|;]\s*/);
    while(chunks.length>1 && bannerMetadataSuffixes.has(normalizeWords(chunks[chunks.length-1])))chunks.pop();
    return chunks.join(' ').replace(/\bfintech\b/gi,' ');
  }
  function bannerSearchWords(value) {
    const text = bannerSearchText(value).replace(/<[^>]*>/g, ' ')
      .replace(/&(?:[a-z]+|#\d+|#x[a-f0-9]+);/gi, ' ')
      .replace(/\b(?:https?:\/\/|www\.)\S+/gi, ' ')
      .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g, ' ')
      .replace(/\bBW3\b/gi, ' bwthreeplaceholder ').replace(/\S*\d\S*/g, ' ').replace(/bwthreeplaceholder/g, 'bw3')
      .replace(/&/g, ' ');
    const searchable = normalizeWords(text).replace(/\b(?:(?:temporarily|temp|permanently|perm)\s+(?:close|closed)|(?:re\s+)?opening\s+soon|closing\s+soon|(?:now|currently)\s+(?:open|closed)|out\s+of\s+business|no\s+longer\s+operating)\b/g,' ');
    const words = searchable.split(' ').filter(word => word.length > 1 && !/^\d{7,}$/.test(word) && !['undefined','null','nan','and','close','closed','open','op','reopened'].includes(word));
    return normalizeBanner(words.join(' ')).split(' ').filter(word => word.length > 1 && !bannerDescriptors.has(word));
  }

  function wildcardWords(value, kind) {
    if (kind === 'address') return addressWildcard(value);
    if (kind === 'banner') {
      const numericBrand = cleanText(withoutBannerStoreNumber(value));
      if (/^\d+$/.test(numericBrand)) return `*${numericBrand}*`;
      const words = bannerSearchWords(value);
      if (!words.length) return '';
      const searchText = canonicalBanner(value).toLowerCase();
      const firstIndex = searchText.indexOf(words[0]);
      const leading = firstIndex > 0 && searchText.slice(0,firstIndex).trim() ? '*' : '';
      return leading + words.map(word => words.length === 1 ? word : word.slice(0,4)).join('*') + '*';
    }
    let words = (kind === 'address' ? normalizeAddress(value) : kind === 'banner' ? normalizeBanner(value) : normalizeWords(value)).split(' ').filter(Boolean);
    if (kind === 'address') words = words.filter(word => !addressNoise.has(word));
    return words.map((word, index) => {
      if (kind === 'address' && index === 0 && /^\d+$/.test(word)) return word;
      if (word.length <= 3) return word;
      return word.slice(0, Math.max(2, Math.min(word.length, kind === 'banner' ? 4 : 5)));
    }).join('*') + (words.length ? '*' : '');
  }

  function storeBannerWildcard(source) {
    let text=cleanText(source.bannerName)
      .replace(/<[^>]*>/g,' ')
      .replace(/^\s*[^a-z0-9]*(?:(?:store|business|banner)\s*name|banner|business|store|name)\s*[:=]\s*/i,'')
      .replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2')
      .replace(/([a-z])([A-Z])/g,'$1 $2')
      ;
    const tokens=[...text.matchAll(/[a-z0-9]+/gi)];
    const street=normalizeAddress(source.address).split(' ').filter(Boolean);
    // Remove an appended address only when it matches this client's address.
    if(street.length>1 && street.some(word=>/^\d/.test(word))){
      const normalized=tokens.map(token=>suffixes.get(token[0].toLowerCase()) || token[0].toLowerCase());
      for(let index=1;index<=tokens.length-street.length;index++){
        if(!street.every((word,offset)=>word===normalized[index+offset]))continue;
        const prefix=text.slice(0,tokens[index].index).trim();
        if(bannerSearchWords(prefix).length || /^\d+$/.test(cleanText(withoutBannerStoreNumber(prefix))))text=prefix;
        break;
      }
    }
    const wildcard=wildcardWords(text,'banner');
    if(wildcard)return wildcard;
    // Keep numeric brands when their only other words are removable descriptors.
    const numeric=normalizeBanner(text).split(' ').filter(word=>!bannerDescriptors.has(word)).join(' ');
    return /^\d/.test(text.trim()) && /^\d+$/.test(numeric)?'*'+numeric+'*':'';
  }

  function normalizeSource(raw) {
    const combinedPhone = `${raw.areaCode || ''}${raw.phone || ''}`;
    const phoneDigits = digits(combinedPhone);
    const explicitStoreNumber = cleanText(raw.storeNumber);
    const inferredStoreNumber = explicitStoreNumber ? '' : inferStoreNumber(raw.bannerName);
    const storeNumber = explicitStoreNumber || inferredStoreNumber;
    return {
      ...raw,
      slId: cleanText(raw.slId),
      bannerName: cleanText(raw.bannerName),
      bannerKey: normalizeBanner(raw.bannerName),
      abbreviationBannerKey: abbreviationBannerKey(raw.bannerName),
      address: cleanText(raw.address),
      addressKey: normalizeAddress(raw.address),
      unitKey: splitAddress(raw.address).unitKey,
      city: cleanText(raw.city),
      cityKey: normalizeWords(raw.city),
      stateKey: normalizeWords(raw.state),
      zip: normalizeZip(raw.zip),
      zip3: createZip3(raw.zip),
      storeNumber,
      storeNumberInferred: !!inferredStoreNumber || !!raw.storeNumberInferred,
      storeKey: normalizeWords(storeNumber),
      phone10: phoneDigits.length >= 10 ? phoneDigits.slice(-10) : '',
      phone7: phoneDigits.length >= 7 ? phoneDigits.slice(-7) : ''
    };
  }

  const wrapBannerSearch = value => value?'*'+value.replace(/^\*+|\*+$/g,'')+'*':'';
  function createSearchPlan(raw) {
    const source = normalizeSource(raw);
    const bannerWildcard = wrapBannerSearch(wildcardWords(source.bannerName, 'banner'));
    const addressWildcard = wildcardWords(source.address, 'address');
    const storeBanner = source.storeNumber ? wrapBannerSearch(storeBannerWildcard(source)) : '';
    const compositeDoor = hyphenatedDoor(source.address);
    const bannerNeedsWildcard = /[0-9]|[^a-z0-9\s]|\band\b/i.test(source.bannerName);
    const candidates = [
      bannerWildcard && source.city && { type: 'banner-city', label: 'Wildcard banner + city', fields: { banner: bannerWildcard, city: source.city } },
      !bannerNeedsWildcard && bannerWildcard && source.zip3 && { type: 'banner-exact-zip', label: 'Full banner words + ZIP3', fields: { banner: wrapBannerSearch(bannerSearchWords(source.bannerName).join('*')), zip: source.zip3 } },
      bannerWildcard && cleanText(source.state) && { type: 'banner-state', label: 'Wildcard banner + state', fields: { banner: bannerWildcard, state: cleanText(source.state) } },
      bannerWildcard && source.zip3 && { type: 'banner-wildcard-zip', label: 'Wildcard banner + ZIP3', fields: { banner: bannerWildcard, zip: source.zip3 } },
      addressWildcard && source.city && { type: 'address-city', label: 'Wildcard address + city', fields: { address: addressWildcard, city: source.city } },
      addressWildcard && cleanText(source.state) && { type: 'address-state', label: 'Wildcard address + state', fields: { address: addressWildcard, state: cleanText(source.state) } },
      addressWildcard && source.zip3 && { type: 'address-zip', label: 'Wildcard address + ZIP3', fields: { address: addressWildcard, zip: source.zip3 } },
      compositeDoor && {type:'address-door',label:'Full hyphenated door number',fields:{address:'*'+compositeDoor.door.replace(/[^a-z0-9]+/gi,'*')+'*',...(source.city?{city:source.city}:cleanText(source.state)?{state:cleanText(source.state)}:source.zip3?{zip:source.zip3}:{})}},
      source.phone7 && { type: 'phone', label: 'Last 7 phone digits', fields: { phone: source.phone7 } },
      source.storeNumber && storeBanner && { type: 'store-banner', label: 'Store number + main banner', fields: { storeNumber: source.storeNumber, banner: storeBanner } }
    ].filter(Boolean);
    const seen = new Set();
    return candidates.filter(query => {
      const signature = JSON.stringify(query.fields);
      if (seen.has(signature)) return false;
      seen.add(signature);
      query.id = `${query.type}:${signature}`;
      return true;
    });
  }

  const includesAddress = (a, b) => a && b && (a === b || (!/^building \d/.test(a) && !/^building \d/.test(b) && (a.includes(b) || b.includes(a))));

  function classify(source, other) {
    const rules = [];
    const fieldMatches = {};
    let score = 0;
    const sameBanner = !!(source.bannerKey && source.bannerKey === other.bannerKey);
    const abbreviationMatch = !sameBanner && !!(source.abbreviationBannerKey && source.abbreviationBannerKey === other.abbreviationBannerKey);
    const sameStore = !!(source.storeKey && source.storeKey === other.storeKey);
    if (sameBanner) { rules.push('Same standardized banner name'); fieldMatches.bannerName=true; score+=15; }
    if (abbreviationMatch) { rules.push('Equivalent banner abbreviation (review required)'); fieldMatches.bannerAbbreviation=true; score+=10; }
    if (sameStore) { rules.push('Same store number'); fieldMatches.storeNumber=true; score+=20; }
    const sameAddress = includesAddress(source.addressKey, other.addressKey);
    if (sameAddress) { const exactAddress=source.addressKey===other.addressKey; rules.push(exactAddress?'Same standardized address':'Same or partial standardized address'); fieldMatches.address=true; score+=exactAddress?25:15; }
    const exactUnitMatch = !!(source.addressKey && source.unitKey && source.unitKey === other.unitKey && source.addressKey === other.addressKey);
    if (exactUnitMatch) { score+=10; fieldMatches.unit=true; rules.push('Same full address and unit'); }
    if (source.unitKey && other.unitKey && source.unitKey !== other.unitKey) rules.push(`Different unit: ${other.unitKey.toUpperCase()} instead of ${source.unitKey.toUpperCase()}`);
    if (sameAddress && sameStore) rules.push('Same address and store number');
    for (const [field,key,points,label] of [['city','cityKey',10,'Same city'],['state','stateKey',10,'Same state']]) {
      if(source[key]&&source[key]===other[key]){fieldMatches[field]=true;score+=points;rules.push(label);}
    }
    const sourceZip=normalizeZip(source.zip);const otherZip=normalizeZip(other.zip);
    if(sourceZip&&sourceZip===otherZip){fieldMatches.zip=true;score+=10;rules.push('Same ZIP');}
    const samePhone10=!!(source.phone10&&source.phone10===other.phone10);
    const samePhone7=!!(source.phone7&&source.phone7===other.phone7);
    if(samePhone10){fieldMatches.phone=true;score+=20;rules.push('Same area code and last seven phone digits');}
    else if(samePhone7){fieldMatches.phone7=true;score+=10;rules.push('Same last seven phone digits (different or missing area code)');}
    const directReason=samePhone10?'Same full 10-digit phone':sameBanner&&sameStore?'Same banner and store number':'';
    const directMatch=!!directReason;
    const scorePercent=Math.min(100,Math.round(score/110*100));
    const classification=directMatch?'Direct Duplicate':scorePercent>=80?'Exact Duplicate':scorePercent>=60?'High-Confidence Duplicate':rules.length?'Partial Duplicate — Review Required':'';
    return { rules, classification, exactUnitMatch, directMatch, directReason, score, scorePercent, fieldMatches };
  }

  function consolidateCandidates(rawSource, observations) {
    const source = normalizeSource(rawSource);
    const grouped = new Map();
    observations.forEach(observation => {
      const candidate = observation.candidate || observation;
      if (source.slId && cleanText(candidate.slId).toLowerCase() === source.slId.toLowerCase()) return;
      const normalized = normalizeSource(candidate);
      const judged = classify(source, normalized);
      if (!judged.classification) return;
      const key = normalized.slId
        ? `id:${normalized.slId.toLowerCase()}`
        : `fallback:${normalized.bannerKey}|${normalized.addressKey}|${normalized.storeKey}|${normalized.phone7}`;
      const current = grouped.get(key) || { key, candidate: { ...candidate, copyFields:[...(candidate.copyFields || [])] }, classification: judged.classification, exactUnitMatch:judged.exactUnitMatch, directMatch:judged.directMatch, directReason:judged.directReason, score:judged.score, scorePercent:judged.scorePercent, fieldMatches:judged.fieldMatches, matchedRules: [], queries: [] };
      const existingFields = new Map((current.candidate.copyFields || []).map(item => [item.header, item]));
      (candidate.copyFields || []).forEach(item => { if (item?.header && item.value && !existingFields.has(item.header)) existingFields.set(item.header, item); });
      current.candidate.copyFields = [...existingFields.values()];
      if (!cleanText(current.candidate.storeStatus) && cleanText(candidate.storeStatus)) current.candidate.storeStatus = candidate.storeStatus;
      if ((judged.exactUnitMatch && !current.exactUnitMatch) || (judged.exactUnitMatch === current.exactUnitMatch && (Number(judged.directMatch) > Number(current.directMatch) || (judged.directMatch === current.directMatch && judged.score > current.score)))) {
        Object.assign(current,{classification:judged.classification,exactUnitMatch:judged.exactUnitMatch,directMatch:judged.directMatch,directReason:judged.directReason,score:judged.score,scorePercent:judged.scorePercent,fieldMatches:judged.fieldMatches});
        current.candidate = {...current.candidate,...candidate,copyFields:current.candidate.copyFields};
      }
      current.matchedRules = [...new Set([...current.matchedRules, ...judged.rules])];
      current.queries = [...new Set([...current.queries, observation.queryId].filter(Boolean))];
      grouped.set(key, current);
    });
    return [...grouped.values()].sort((a,b)=>Number(b.exactUnitMatch)-Number(a.exactUnitMatch)||Number(b.directMatch)-Number(a.directMatch)||b.score-a.score||String(a.candidate.slId||'').localeCompare(String(b.candidate.slId||'')));
  }

  function explainCandidate(rawSource, result) {
    const source = normalizeSource(rawSource || {});
    const candidate = normalizeSource(result.candidate || result);
    const matches = result.fieldMatches || {};
    const reasons = [];
    if (result.exactUnitMatch) reasons.push('Same address and unit');
    else if (matches.address) reasons.push('Same or similar address');
    if (matches.bannerName) reasons.push('Same business name');
    else {
      const names = bannerSearchWords(candidate.bannerName);
      if (bannerSearchWords(source.bannerName).some(word => word.length >= 3 && names.includes(word))) reasons.push('Similar business name');
    }
    if (matches.storeNumber) reasons.push('Same store number');
    if (matches.phone) reasons.push('Same phone number');
    else if (matches.phone7) reasons.push('Same last 7 phone digits');
    if (!reasons.length && matches.zip) reasons.push('Same ZIP');
    if (!reasons.length && matches.city) reasons.push('Same city');
    const conflicts = [];
    if (source.unitKey && candidate.unitKey && source.unitKey !== candidate.unitKey) conflicts.push(`Different unit: ${candidate.unitKey.toUpperCase()} instead of ${source.unitKey.toUpperCase()}`);
    if (source.storeKey && candidate.storeKey && source.storeKey !== candidate.storeKey) conflicts.push(`Different store number: ${candidate.storeNumber} instead of ${source.storeNumber}`);
    return {summary: reasons.slice(0,3).join('; ') || 'Review this possible match', conflicts};
  }

  function getTopTdIds(results) {
    const ids = [];
    for (const item of results || []) {
      const id = cleanText((item.candidate || item).slId);
      if (/^\d+$/.test(id) && !ids.includes(id)) ids.push(id);
      if (ids.length === 5) break;
    }
    return ids;
  }

  const formatTdCopy = candidate => cleanText(candidate?.slId);
  const formatFullCopy = candidate => {
    const fields = candidate?.copyFields || [];
    if (fields.length) return fields.filter(item => item?.header && item.value != null && String(item.value).trim()).map(item => `${cleanText(item.header)}: ${cleanText(item.value)}`).join('\n');
    return [['SL_ID',candidate?.slId],['SL_STORE_NAME',candidate?.bannerName],['SL_STORE_NUMBER',candidate?.storeNumber],['SL_PA_LINE1',candidate?.address],['SL_PA_CITY_NAME',candidate?.city],['SL_PA_STATE_CODE',candidate?.state],['SL_PA_POSTAL_CODE',candidate?.zip],['PHONE',candidate?.phone]].filter(([,v]) => cleanText(v)).map(([h,v]) => `${h}: ${cleanText(v)}`).join('\n');
  };

  return { cleanText, normalizeWords, normalizeBanner, inferStoreNumber, bannerSearchWords, splitAddress, normalizeAddress, addressWildcard, normalizePostal, normalizeZip, createZip3, wildcardWords, storeBannerWildcard, normalizeSource, createSearchPlan, consolidateCandidates, explainCandidate, getTopTdIds, formatTdCopy, formatFullCopy };
});
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PickerRunController = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const timeout = async (promise,ms,onTimeout,signal) => {
    let timer,onAbort,timedOut=false;
    try { return await Promise.race([promise,new Promise(resolve => {
      onAbort=()=>{if(!timedOut)resolve({status:'incomplete',rows:[],diagnostic:'Search cancelled'});};
      signal?.addEventListener('abort',onAbort,{once:true});
      if(signal?.aborted)onAbort();
      timer=setTimeout(()=>{timedOut=true;onTimeout?.();resolve({status:'incomplete',rows:[],diagnostic:`Timed out after ${Math.round(ms/1000)} seconds`});},ms);
    })]); } finally {clearTimeout(timer);signal?.removeEventListener('abort',onAbort);}
  };

  function createRunController(options) {
    const adapter = options.adapter;
    const onState = options.onState || (() => {});
    const queryTimeoutMs = options.queryTimeoutMs || 30000;
    const runTimeoutMs = options.runTimeoutMs || 180000;
    const safetyDelayMs = options.safetyDelayMs == null ? 900 : options.safetyDelayMs;
    let active = false;
    let paused = false;
    let cancelled = false;
    let resumeResolve = null;
    let currentAborter = null;
    let currentQuery = null;
    let pauseStarted = 0;
    let pausedMs = 0;

    const publish = state => onState({ updatedAt: Date.now(), ...state, ...(paused && ['running','waiting'].includes(state.status) ? {status:'paused'} : {}) });
    const awaitResume = () => paused ? new Promise(resolve => { resumeResolve = resolve; }) : Promise.resolve();

    async function start(plan) {
      if (active) return {status:'busy',observations:[],diagnostic:'A search is already running'};
      active = true; paused = false; cancelled = false;
      const startedAt = Date.now();
      pausedMs = 0; pauseStarted = 0;
      const elapsed = () => Date.now() - startedAt - pausedMs - (paused ? Date.now() - pauseStarted : 0);
      const observations = [];
      try {
        publish({ status: 'running', progress: 0, total: plan.length, observations: [], activeQuery: null, progressText: `Search 0 of ${plan.length}` });
        for (let index = 0; index < plan.length; index += 1) {
          if (cancelled) break;
          await awaitResume();
          if (cancelled || elapsed() >= runTimeoutMs) break;
          const query = plan[index];
          currentQuery = query;
          publish({ status: 'waiting', progress: index + 1, total: plan.length, observations, activeQuery: query, progressText: `Search ${index + 1} of ${plan.length}` });
          const remainingMs = Math.max(1, runTimeoutMs - elapsed());
          const aborter = new AbortController();
          currentAborter = aborter;
          const result = await timeout(Promise.resolve().then(() => adapter(query, { signal: aborter.signal })).catch(error => ({status:'incomplete',rows:[],diagnostic:'Search could not finish: '+String(error?.message || 'Unexpected failure').split(/[\r\n]/)[0].slice(0,180)})), Math.min(queryTimeoutMs, remainingMs), () => aborter.abort(),aborter.signal);
          currentAborter = null;
          observations.push({ queryId: query.id, query, ...result });
          currentQuery = null;
          publish({ status: 'running', progress: index + 1, total: plan.length, observations, activeQuery: null, completedQuery: query, progressText: `Search ${index + 1} of ${plan.length}` });
          if(options.stopOnIncomplete && result.status !== 'complete') break;
          if (index < plan.length - 1 && !cancelled) await wait(safetyDelayMs);
        }
        await awaitResume();
        const incomplete = observations.some(item => item.status !== 'complete') || observations.length < plan.length;
        const status = cancelled ? 'cancelled' : incomplete ? 'incomplete' : 'completed';
        const failure = observations.find(item => item.status !== 'complete');
        const diagnostic = cancelled ? 'Search stopped.' : incomplete ? ((failure?.diagnostic || 'Not all checks finished. Retry the incomplete searches.') + (options.stopOnIncomplete && failure ? ' No further searches were submitted. Review the page before retrying.' : '')) : '';
        const result = { status, observations, activeQuery: null, progress: observations.length, total: plan.length, diagnostic };
        publish(result);
        return result;
      } finally {
        active = false; paused = false; resumeResolve = null; currentAborter = null;
      }
    }

    return {
      start,
      pause() { if (active && !paused) { paused = true; pauseStarted = Date.now(); publish({ status: 'paused' }); } },
      resume() { if (active && paused) { pausedMs += Date.now() - pauseStarted; paused = false; if (resumeResolve) resumeResolve(); resumeResolve = null; publish({ status: currentQuery ? 'waiting' : 'running', activeQuery: currentQuery }); } },
      cancel() { cancelled = true; paused = false; currentAborter?.abort(); if (resumeResolve) resumeResolve(); resumeResolve = null; publish({ status: 'cancelled' }); },
      isActive() { return active; }
    };
  }

  return { createRunController };
});
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PickerSemanticDiscovery = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const ALIASES = {
    slId: ['slid','sourceid'], storeStatus: ['storestatus','status'], bannerName: ['slstorename','storename','tdlinxstorename','banner','bannername'],
    storeNumber: ['slstorenumber','storenumber','store','tdlinxstorenumber'], address: ['slpaline1','streetaddress','accstreetaddress','address','addressline'],
    city: ['slpacityname','city'], state: ['slpastatecode','state','statecode'], zip: ['slpapostalcode','postalcode','zipcode','zip'],
    areaCode: ['phoneareacode','areacode'], phone: ['phone','phonenumber','telephone']
  };
  const normalizeSemanticName = value => String(value || '').replace(/[↑↓↕▲▼]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const canonicalFor = value => {
    const normalized = normalizeSemanticName(value);
    return Object.keys(ALIASES).find(key => ALIASES[key].includes(normalized));
  };
  function buildHeaderMap(headers) {
    const map = {};
    (headers || []).forEach((header, index) => { const key = canonicalFor(typeof header === 'object' ? (header.title || header.text || '') : header); if (key && map[key] == null) map[key] = index; });
    return map;
  }
  function scoreSourceTable(tableModel) {
    const map = buildHeaderMap(tableModel?.headers || []);
    let score = ['slId','bannerName','address','city','state','zip','storeNumber'].reduce((n, key) => n + (map[key] != null ? 3 : 0), 0);
    if (map.slId != null && map.bannerName != null) score += 8;
    if (tableModel?.highlightedRows === 1) score += 10;
    if (tableModel?.highlightedRows > 1) score -= 20;
    return score;
  }
  function selectHighlightedRow(rows) {
    const selected = (rows || []).filter(row => !!row.rowHighlight || Number(row.cellHighlights || 0) > 0 || row.ariaSelected === true);
    if (!selected.length) return { error:'no-highlighted-row', candidates:[] };
    if (selected.length > 1) return { error:'multiple-highlighted-rows', candidates:selected };
    return { row:selected[0] };
  }
  function extractCanonicalRow(headerMap, cells, headers) {
    const canonical = {};
    Object.entries(headerMap || {}).forEach(([key, index]) => { const value = String(cells?.[index] ?? '').replace(/\s+/g, ' ').trim(); if (value) canonical[key] = value; });
    if (canonical.areaCode || canonical.phone) canonical.phone = `${canonical.areaCode || ''}${canonical.phone || ''}`;
    delete canonical.areaCode;
    const usefulIndexes = new Set(Object.values(headerMap || {}));
    const copyFields = (headers || []).map((header, index) => ({ header:String(header || '').replace(/\s+/g,' ').trim(), value:String(cells?.[index] ?? '').replace(/\s+/g,' ').trim(), index })).filter(item => usefulIndexes.has(item.index) && item.header && item.value).map(({header,value})=>({header,value}));
    return { canonical, copyFields };
  }
  const FIELD_ALIASES = { banner:['banner','bannername','storename','tdlinxstorename'], storeNumber:['storenumber','store','tdlinxstorenumber'], address:['address','addressline','streetaddress'], city:['city'], state:['state','statecode'], zip:['zip','zipcode','postalcode'], phone:['phone','phonenumber','telephone'] };
  const methodWeight = { testid:100, forlabel:90, aria:85, container:70, label:70 };
  function chooseFieldCandidate(field, candidates) {
    const aliases = FIELD_ALIASES[field] || [field];
    const scored = (candidates || []).map(candidate => {
      const labels = (candidate.labels || []).map(normalizeSemanticName);
      const match = Math.max(0, ...labels.map(label => aliases.includes(label) ? 30 : aliases.some(a => label.includes(a) || a.includes(label)) ? 18 : 0));
      return { ...candidate, confidence:(methodWeight[candidate.method] || 0) + match };
    }).filter(x => x.confidence > 20).sort((a,b) => b.confidence-a.confidence);
    if (!scored.length) return { error:'field-not-found', candidates:[] };
    if (scored[1] && scored[1].confidence === scored[0].confidence) return { error:'ambiguous-field', candidates:scored.filter(x => x.confidence === scored[0].confidence) };
    return scored[0];
  }
  const text = el => String(el?.getAttribute?.('title') || el?.textContent || '').replace(/\s+/g,' ').trim();
  function discoverFieldControl(root, field) {
    if (!root?.querySelectorAll) return { error:'field-not-found', candidates:[] };
    const candidates = [];
    [...root.querySelectorAll('input:not([type="checkbox"]), textarea')].forEach(input => {
      const group = input.closest('.horizontalPanelMM, .form-group, [role="group"], .MuiGrid-container') || input.parentElement;
      const labels = [];
      const testid = input.getAttribute('data-testid') || '';
      if (testid) labels.push(testid.replace(/textfield|input/gi,''));
      if (input.labels) labels.push(...[...input.labels].map(text));
      ['aria-label','placeholder','name'].forEach(attr => { const v=input.getAttribute(attr); if(v) labels.push(v); });
      if (group) labels.push(...[...group.querySelectorAll('label,[title],.MuiFormLabel-root')].map(text));
      const checkbox = group?.querySelector('input[type="checkbox"]') || null;
      const method = testid && normalizeSemanticName(testid).includes('grid') ? 'testid' : input.labels?.length ? 'forlabel' : input.getAttribute('aria-label') ? 'aria' : 'container';
      candidates.push({ input, checkbox, labels, method });
    });
    return chooseFieldCandidate(field, candidates);
  }
  function elementHighlighted(element) {
    if (!element) return false;
    if (element.getAttribute?.('aria-selected') === 'true' || element.matches?.('.selected,.highlighted,.Mui-selected,[data-selected="true"]')) return true;
    return false;
  }
  const background = element => {
    const style=typeof getComputedStyle==='function'?getComputedStyle(element):element?.style;
    const value=String(style?.backgroundColor||'').replace(/\s+/g,'');
    return !value || value==='transparent' || value==='rgba(0,0,0,0)' ? '' : value;
  };
  const isSalientColor = value => {
    const rgb=String(value||'').match(/[\d.]+/g)?.slice(0,3).map(Number)||[];
    return rgb.length===3 && Math.max(...rgb)-Math.min(...rgb)>=70;
  };
  function inspectTable(table) {
    const headers = [...table.querySelectorAll('thead th')].map(cell => cell.getAttribute('title') || cell.querySelector('[title]')?.getAttribute('title') || text(cell));
    const elements=[...table.querySelectorAll('tbody tr')].filter(row=>row.querySelector('td'));
    const rowColors=elements.map(row=>[...row.querySelectorAll('td')].map(cell=>background(cell)||background(row)));
    const counts=new Map(); rowColors.flat().filter(Boolean).forEach(color=>counts.set(color,(counts.get(color)||0)+1));
    const dominant=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
    const rows = elements.map((row,index) => {
      const colors=rowColors[index].filter(Boolean); const colorCounts=new Map(); colors.forEach(c=>colorCounts.set(c,(colorCounts.get(c)||0)+1));
      const strongest=[...colorCounts.entries()].sort((a,b)=>b[1]-a[1])[0];
      const consistent=!!strongest && strongest[1]>=Math.max(2,Math.ceil(rowColors[index].length/2));
      const relativeHighlight=consistent && (strongest[0]!==dominant || (elements.length===1 && isSalientColor(strongest[0])));
      return { element:row, rowHighlight:elementHighlighted(row)||relativeHighlight, cellHighlights:relativeHighlight?strongest[1]:[...row.querySelectorAll('td')].filter(elementHighlighted).length, ariaSelected:row.getAttribute('aria-selected') === 'true' };
    });
    return { element:table, headers, rows, highlightedRows:rows.filter(r => r.rowHighlight || r.cellHighlights || r.ariaSelected).length };
  }
  function discoverSource(root) {
    const tables = [...(root || document).querySelectorAll('table')]
      .filter(table => !table.closest('.modal-content-cls,[role="dialog"]') && table.getAttribute('data-testid') !== 'manual-match-search-table')
      .map(inspectTable).sort((a,b) => scoreSourceTable(b)-scoreSourceTable(a));
    if (!tables.length || scoreSourceTable(tables[0]) < 12) return { error:'source-table-not-found' };
    if (tables[1] && scoreSourceTable(tables[1]) === scoreSourceTable(tables[0])) return { error:'ambiguous-source-table' };
    const selected = selectHighlightedRow(tables[0].rows);
    if (selected.error) return { ...selected, table:tables[0].element };
    const cells = [...selected.row.element.querySelectorAll('td')].map(text);
    return { ...extractCanonicalRow(buildHeaderMap(tables[0].headers), cells, tables[0].headers), table:tables[0].element, row:selected.row.element, method:'semantic-highlight' };
  }
  return { ALIASES, FIELD_ALIASES, normalizeSemanticName, buildHeaderMap, scoreSourceTable, selectHighlightedRow, extractCanonicalRow, chooseFieldCandidate, discoverFieldControl, inspectTable, discoverSource };
});
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.PickerGsrsTableAdapter=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const SOURCE_XPATH="//*[@data-testid='manual-match-table']//table[contains(concat(' ', normalize-space(@class), ' '), ' table-wrap-cls ')]";
  const RESULTS_XPATH="//*[@data-testid='manual-match-search-table']";
  const TABLE_XPATH='/html/body/div[3]/div[3]/div/div[2]/div/div[4]/div/div/div[1]/table';
  const HEADER_XPATH=`${TABLE_XPATH}/thead`;
  const CLIENT_ROW_XPATH=`${TABLE_XPATH}/tbody/tr[1]`;
  const CANDIDATE_ROWS_XPATH=`${TABLE_XPATH}/tbody/tr[position() >= 2]`;
  const SELECTORS={source:'[data-testid="manual-match-table"] table.table-wrap-cls',results:'table[data-testid="manual-match-search-table"], [data-testid="manual-match-search-table"] table'};
  const normalize=value=>String(value||'').replace(/[↑↓↕▲▼]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const PROFILE_HEADERS={
    storeView:{slId:['SL_ID'],storeStatus:['STORE_STATUS'],bannerName:['SL_STORE_NAME'],storeNumber:['SL_STORE_NUMBER'],address:['SL_PA_LINE1'],city:['SL_PA_CITY_NAME'],state:['SL_PA_STATE_CODE'],zip:['SL_PA_POSTAL_CODE'],areaCode:['PHONE_AREA_CODE'],phone:['PHONE','SL_PHONE_NUMBER']},
    retailSync:{slId:['RS_ID'],storeStatus:['STORE_STATUS'],bannerName:['RS_STORE_NAME'],storeNumber:['RS_STORE_NUMBER'],address:['RS_PA_LINE1'],city:['RS_PA_CITY_NAME'],state:['RS_PA_STATE_CODE'],zip:['RS_PA_POSTAL_CODE'],areaCode:['PHONE_AREA_CODE'],phone:['RS_PHONE_NUMBER']}
  };
  const PROFILE_COLUMN_INDEXES={
    storeView:{slId:0,bannerName:2,storeNumber:3,address:4,city:5,state:6,zip:7,phone:8,areaCode:9},
    retailSync:{slId:0,bannerName:1,storeNumber:2,address:4,city:5,state:6,zip:7,areaCode:8,phone:9}
  };
  const normalizedProfiles=Object.fromEntries(Object.entries(PROFILE_HEADERS).map(([p,fields])=>[p,Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.map(normalize)]))]));
  function detectProfile(headers){const names=(headers||[]).map(normalize);const store=names.some(x=>x==='SLID'||x==='SLSTORENAME');const retail=names.some(x=>x==='RSID'||x==='RSSTORENAME');return store&&retail?'ambiguous':store?'storeView':retail?'retailSync':'unknown';}
  function buildProfileHeaderMap(headers,profile){const aliases=normalizedProfiles[profile]||normalizedProfiles.storeView;const names=(headers||[]).map(normalize);const map={};for(const [field,values] of Object.entries(aliases)){const index=names.findIndex(x=>values.includes(x));if(index>=0)map[field]=index;}return map;}
  function hasStableLayout(headers,profile){const names=(headers||[]).map(normalize);const indexes=PROFILE_COLUMN_INDEXES[profile];const aliases=normalizedProfiles[profile];return !!(indexes&&aliases&&['slId','bannerName','storeNumber'].every(field=>aliases[field]?.includes(names[indexes[field]])));}
  function findScopedTable(root,kind='source'){const selector=SELECTORS[kind];const matches=[...(root||document).querySelectorAll(selector)];if(matches.length===1)return{table:matches[0]};return{error:matches.length?`multiple-${kind}-tables`:`${kind}-table-not-found`,count:matches.length};}
  const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
  function extractRow(headers,cells,profile){const headerMap=buildProfileHeaderMap(headers,profile);const map=hasStableLayout(headers,profile)?PROFILE_COLUMN_INDEXES[profile]:headerMap;const row={};for(const [field,index] of Object.entries(map)){const value=clean(cells[index]);if(value)row[field]=value;}for(const [field,index] of Object.entries(headerMap)){if(!row[field]){const value=clean(cells[index]);if(value)row[field]=value;}}
    const names=headers.map(normalize);const phoneAliases=normalizedProfiles[profile]?.phone||[];const phoneValues=names.map((name,index)=>phoneAliases.includes(name)?clean(cells[index]):'').filter(Boolean);if(phoneValues.length)row.phone=phoneValues.find(value=>String(value).replace(/\D/g,'').length>=7)||phoneValues[0];
    const area=String(row.areaCode||'').replace(/\D/g,'');const phone=String(row.phone||'').replace(/\D/g,'');
    if(area||phone)row.phone=phone.startsWith(area)&&area?phone:`${area}${phone}`;delete row.areaCode;
    const allAliases=new Set(Object.values(normalizedProfiles[profile]||{}).flat());const useful=new Set(names.map((name,index)=>allAliases.has(name)?index:-1).filter(index=>index>=0));row.copyFields=headers.map((header,index)=>({header:clean(header),value:clean(cells[index]),index})).filter(x=>useful.has(x.index)&&x.header&&x.value).map(({header,value})=>({header,value}));return row;}
  function modelFromTable(table,sourceOnly=false,selectedSource=false){
    if(Array.isArray(table?.headers)&&Array.isArray(table?.rows))return table;
    const headers=[...table.querySelectorAll('thead th')].map(cell=>clean(cell.getAttribute('title')||cell.querySelector('[title]')?.getAttribute('title')||cell.textContent));
    const elements=[...table.querySelectorAll('tbody tr')].filter(row=>row.querySelector('td'));
    let selectedIndexes=elements.map((row,index)=>row.matches('.Mui-selected,.selected,.highlighted,[aria-selected="true"],[data-selected="true"]')?index:-1).filter(index=>index>=0);
    const chosen=(selectedSource||sourceOnly)&&selectedIndexes.length===1?[elements[selectedIndexes[0]]]:sourceOnly?elements.slice(0,1):elements;
    if((selectedSource||sourceOnly)&&selectedIndexes.length===1)selectedIndexes=[0];
    const rows=chosen.map(row=>[...row.querySelectorAll('td')].map(cell=>clean(cell.textContent)));
    return{headers,rows,selectedIndexes,sourceRowCount:elements.length};
  }
  function modelFromConfiguredXpaths(root,sourceOnly=false){const doc=root?.ownerDocument||root;if(!doc?.evaluate)return null;const XR=doc.defaultView?.XPathResult||globalThis.XPathResult;if(!XR)return null;const first=xpath=>doc.evaluate(xpath,doc,null,XR.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue;const table=first(TABLE_XPATH);const header=first(HEADER_XPATH);const client=first(CLIENT_ROW_XPATH);if(!table||!header||!client||table.closest?.('[data-testid="manual-match-search-table"]'))return null;const headers=[...header.querySelectorAll('th')].map(cell=>clean(cell.getAttribute('title')||cell.querySelector('[title]')?.getAttribute('title')||cell.textContent));const rowCells=row=>[...row.querySelectorAll('td')].map(cell=>clean(cell.textContent));const result=sourceOnly?{snapshotLength:0}:doc.evaluate(CANDIDATE_ROWS_XPATH,doc,null,XR.ORDERED_NODE_SNAPSHOT_TYPE,null);const candidates=[];for(let i=0;i<result.snapshotLength;i++)candidates.push(rowCells(result.snapshotItem(i)));return{headers,rows:[rowCells(client),...candidates]};}
  function extractSourceAndCandidates(table,requestedProfile){const model=modelFromTable(table);if(!model.headers.length)return{error:'source-headers-not-found'};const detected=detectProfile(model.headers);const effective=requestedProfile==='custom'?'storeView':requestedProfile||detected;if(detected==='unknown'||detected==='ambiguous')return{error:`profile-${detected}`};if(effective!==detected)return{error:'profile-mismatch',detectedProfile:detected,requestedProfile};if(!model.rows.length)return{error:'source-row-not-found'};const rows=model.rows.map(cells=>extractRow(model.headers,cells,detected));return{profile:detected,headers:model.headers,source:rows[0],candidates:rows.slice(1),sourceRowCount:model.rows.length,initialCandidateCount:Math.max(0,model.rows.length-1)};}
  function extractFromDocument(root,requestedProfile,options={}){
    const scoped=findScopedTable(root,'source');
    if(scoped.table){
      const model=modelFromTable(scoped.table,options.includeCandidates===false,true);
      if(model.selectedIndexes?.length>1)return{error:'multiple-highlighted-rows'};
      if(model.selectedIndexes?.length===1){
        const source=extractSourceAndCandidates({headers:model.headers,rows:[model.rows[model.selectedIndexes[0]]]},requestedProfile);
        if(source.error)return source;
        const results=options.includeCandidates===false?{}:findScopedTable(root,'results');
        const candidates=[];
        if(results.table){const resultModel=modelFromTable(results.table),profile=detectProfile(resultModel.headers);if(normalizedProfiles[profile])for(const cells of resultModel.rows)candidates.push(extractRow(resultModel.headers,cells,profile));}
        return{...source,candidates,sourceRowCount:model.sourceRowCount??model.rows.length,initialCandidateCount:candidates.length};
      }
      return extractSourceAndCandidates(model,requestedProfile);
    }
    if(scoped.error==='multiple-source-tables')return scoped;
    const configured=modelFromConfiguredXpaths(root,options.includeCandidates===false);
    if(configured)return extractSourceAndCandidates(configured,requestedProfile);
    return scoped;
  }
  function mergeCustomExtraction(extraction,overrides){const source={...(extraction?.source||{})};for(const [key,value] of Object.entries(overrides||{})){if(String(value||'').trim())source[key]=value;}return{...extraction,source};}
  const sourceSignature=extraction=>JSON.stringify([extraction?.profile,extraction?.source?.slId,extraction?.source?.bannerName,extraction?.source?.storeNumber,extraction?.source?.address,extraction?.source?.zip]);
  return{SOURCE_XPATH,RESULTS_XPATH,TABLE_XPATH,HEADER_XPATH,CLIENT_ROW_XPATH,CANDIDATE_ROWS_XPATH,SELECTORS,PROFILE_HEADERS,PROFILE_COLUMN_INDEXES,detectProfile,buildProfileHeaderMap,hasStableLayout,findScopedTable,extractRow,extractSourceAndCandidates,extractFromDocument,mergeCustomExtraction,sourceSignature};
});
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PickerManualMatchAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const Semantic = typeof PickerSemanticDiscovery !== 'undefined' ? PickerSemanticDiscovery : (typeof require === 'function' ? require('./semantic-discovery') : null);
  const Gsrs = typeof PickerGsrsTableAdapter !== 'undefined' ? PickerGsrsTableAdapter : (typeof require === 'function' ? require('./gsrs-table-adapter') : null);
  const FIELD_CONTROLS = {
    banner: { checkbox: 'grid-1-checkbox', input: 'grid-1-textfield' },
    storeNumber: { checkbox: 'grid-2-checkbox', input: 'grid-2-textfield' },
    address: { checkbox: 'grid-3-checkbox', input: 'grid-3-textfield' },
    city: { checkbox: 'grid-4-checkbox', input: 'grid-4-textfield' },
    state: { checkbox: 'grid-5-checkbox', input: 'grid-5-textfield' },
    zip: { checkbox: 'grid-6-checkbox', input: 'grid-6-textfield' },
    phone: { checkbox: 'grid-12-checkbox', input: 'grid-12-textfield' }
  };
  const PROFILE_CONTROLS = {
    storeView: FIELD_CONTROLS,
    retailSync: {
      banner:{checkbox:'grid-2-checkbox',input:'grid-2-textfield'}, storeNumber:{checkbox:'grid-9-checkbox',input:'grid-9-textfield'},
      address:{checkbox:'grid-3-checkbox',input:'grid-3-textfield'}, city:{checkbox:'grid-4-checkbox',input:'grid-4-textfield'},
      state:{checkbox:'grid-5-checkbox',input:'grid-5-textfield'}, zip:{checkbox:'grid-6-checkbox',input:'grid-6-textfield'},
      phone:{checkbox:'grid-10-checkbox',input:'grid-10-textfield'}
    }
  };

  const controlsForQuery = (query, profile = 'storeView') => Object.entries(query.fields || {}).map(([key, value]) => ({ key, ...(PROFILE_CONTROLS[profile] || FIELD_CONTROLS)[key], value })).filter(item => item.input);
  const rowFromCells = (cells, headers = []) => {
    if (headers.length && Semantic) {
      const extracted = Semantic.extractCanonicalRow(Semantic.buildHeaderMap(headers), cells, headers);
      return { ...extracted.canonical, copyFields: extracted.copyFields };
    }
    const names = headers.map(value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const valueFor = (...keys) => { const index = names.findIndex(name => keys.includes(name)); return index >= 0 ? cells[index] || '' : ''; };
    if (names.length) return {
      slId: valueFor('SLID'), storeStatus: valueFor('STORESTATUS'), bannerName: valueFor('SLSTORENAME','STORENAME'),
      storeNumber: valueFor('SLSTORENUMBER','STORENUMBER'), address: valueFor('SLPALINE1','STREETADDRESS'),
      city: valueFor('SLPACITYNAME','CITY'), state: valueFor('SLPASTATECODE','STATE'), zip: valueFor('SLPAPOSTALCODE','POSTALCODE','ZIP'),
      phone: `${valueFor('PHONEAREACODE','AREACODE')}${valueFor('PHONE','PHONENUMBER')}`
    };
    return { slId: cells[0] || '', storeStatus: cells[1] || '', bannerName: cells[2] || '', storeNumber: cells[3] || '', address: cells[4] || '', city: cells[5] || '', state: cells[6] || '', zip: cells[7] || '' };
  };

  const evaluate = (xpath, context) => {
    const doc = context?.ownerDocument || context || document;
    return doc.evaluate(xpath, context || doc, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
  };
  const findDialog = () => typeof document === 'undefined' ? null : evaluate("//div[contains(@class,'modal-content-cls')][.//*[@data-testid='modal-title' and normalize-space()='MANUAL MATCH']]", document);
  const byTestId = (dialog, id) => dialog?.querySelector(`[data-testid="${id}"]`);

  const controlMatchesField = (input, key) => {
    const aliases=Semantic?.FIELD_ALIASES?.[key] || [key];
    const values=['id','name','aria-label'].map(name=>input?.getAttribute?.(name)).filter(Boolean);
    if (input?.labels) values.push(...[...input.labels].map(label=>label.textContent));
    const container=input?.closest?.('.MuiGrid-item, .MuiFormControl-root, label, [role="group"]');
    if(container?.textContent) values.push(container.textContent);
    return values.map(Semantic?.normalizeSemanticName || (value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,''))).some(value=>aliases.includes(value));
  };

  const discoverControl = (dialog, key, profile = 'storeView') => {
    const fixed = (PROFILE_CONTROLS[profile] || FIELD_CONTROLS)[key];
    const input = fixed && byTestId(dialog, fixed.input);
    const checkbox = fixed && byTestId(dialog, fixed.checkbox);
    if (input && checkbox && controlMatchesField(input,key)) return { input, checkbox, method:'verified-testid', confidence:100 };
    const semantic = Semantic?.discoverFieldControl(dialog, key);
    if (semantic && !semantic.error && semantic.input && semantic.checkbox) return semantic;
    return semantic || { error:'field-not-found' };
  };

  function setInputValue(input, value) {
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(input, value); else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function captureSearchFields(dialog, profile = 'storeView') {
    const fields = [], seenInputs = new Set(), seenCheckboxes = new Set();
    const add = (input, checkbox) => {
      if (seenInputs.has(input)) input = null;
      if (seenCheckboxes.has(checkbox)) checkbox = null;
      if (!input && !checkbox) return;
      if (input) seenInputs.add(input);
      if (checkbox) seenCheckboxes.add(checkbox);
      fields.push({input,checkbox,value:input?.value,checked:checkbox?.checked});
    };
    // Include every search-filter row, including filters unknown to the query planner.
    // Result-selection checkboxes have no search text field and are excluded.
    for (const input of dialog.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="submit"]):not([type="button"]),textarea')) {
      if (input.closest('table,[data-testid="manual-match-search-table"],[data-testid="manual-match-table"]')) continue;
      const group = input.closest('.horizontalPanelMM,.form-group,[role="group"],.MuiGrid-container');
      if (!group) continue;
      const checkboxes = [...group.querySelectorAll('input[type="checkbox"]')];
      if (!checkboxes.length) continue;
      add(input,checkboxes.length === 1 ? checkboxes[0] : null);
      checkboxes.forEach(checkbox => add(null,checkbox));
    }
    for (const key of Object.keys(FIELD_CONTROLS)) {
      const {input,checkbox} = discoverControl(dialog,key,profile);
      add(input,checkbox);
    }
    return fields;
  }

  function clearSearchFilters(snapshot) {
    if (!snapshot || findDialog() !== snapshot.dialog) return {ok:false,diagnostic:'Manual Match dialog changed'};
    try {
      for (const {checkbox} of snapshot.fields) {
        if (!checkbox?.checked) continue;
        if (checkbox.disabled) return {ok:false,diagnostic:'A selected search filter is disabled and could not be unchecked'};
        checkbox.click();
        if (checkbox.checked) return {ok:false,diagnostic:'A previous search filter could not be unchecked'};
      }
      if (snapshot.fields.some(({checkbox}) => checkbox?.checked)) return {ok:false,diagnostic:'A previous search filter was reselected by the form'};
      return {ok:true};
    } finally {
      // Unchecking a filter can clear its value; restore values before preparing the new query.
      snapshot.fields.forEach(({input,value}) => {if (input?.isConnected && input.value !== value) setInputValue(input,value);});
    }
  }

  function findSearchButton(dialog) {
    const visible = element => !!element.getClientRects().length && !element.closest('[hidden],[aria-hidden="true"]') && getComputedStyle(element).visibility !== 'hidden';
    const candidates = [...dialog.querySelectorAll('button,input[type="submit"],[role="button"]')].filter(visible)
      .filter(element => !element.disabled && /^search$/i.test(String(element.textContent || element.value || element.getAttribute('aria-label') || '').trim()));
    const standard = candidates.filter(element => element.getAttribute('data-testid') === 'search-button');
    const matches = standard.length ? standard : candidates;
    return matches.length === 1 ? {button:matches[0]} : {error:matches.length?'Multiple Search buttons found':'Visible Search button not found'};
  }

  function beginSearchSession(profile = 'storeView') {
    const snapshot=captureFields(profile);
    try {
      const cleared=clearSearchFilters(snapshot);
      if(!cleared.ok){restoreFields(snapshot);return cleared;}
      return {ok:true,snapshot,profile,closed:false};
    }catch{
      restoreFields(snapshot);
      return {ok:false,diagnostic:'The initial search filters could not be prepared. Review the form before retrying.'};
    }
  }

  function endSearchSession(session) {
    if(!session || session.closed)return {ok:true};
    session.closed=true;
    return restoreFields(session.snapshot);
  }

  function selectSearchFilters(dialog,controls,profile = 'storeView') {
    if(findDialog()!==dialog)return {ok:false,diagnostic:'Manual Match dialog changed'};
    const fields=captureSearchFields(dialog,profile);
    const wanted=new Set(controls.map(control=>control.checkbox));
    try {
      // Keep shared filters selected; remove only filters not used by the next query.
      for(const {checkbox} of fields){
        if(!checkbox?.checked || wanted.has(checkbox))continue;
        if(checkbox.disabled)return {ok:false,diagnostic:'A previous search filter could not be changed'};
        checkbox.click();
        if(checkbox.checked)return {ok:false,diagnostic:'A previous search filter stayed selected'};
      }
    } finally {
      fields.forEach(({input,value})=>{if(input?.isConnected && input.value!==value)setInputValue(input,value);});
    }
    for(const {checkbox,input,value} of controls){
      if(!checkbox || !input || checkbox.isConnected===false || input.isConnected===false)return {ok:false,diagnostic:'A required search filter changed. Retry the search.'};
      if(!checkbox.checked)checkbox.click();
      if(String(input.value)!==String(value))setInputValue(input,value);
      if(!checkbox.checked || String(input.value).trim()!==String(value).trim())return {ok:false,diagnostic:'The required search filter or value was not accepted'};
    }
    if(fields.some(({checkbox})=>checkbox?.checked && !wanted.has(checkbox)))return {ok:false,diagnostic:'An unrelated search filter stayed selected'};
    return {ok:true};
  }

  function prepareQuery(query, options = {}) {
    const dialog = findDialog();
    if (!dialog) return { ok: false, diagnostic: 'Manual Match dialog not open' };
    const profile = options.profile === 'retailSync' ? 'retailSync' : 'storeView';
    if(options.session){
      if(options.session.closed || options.session.snapshot.dialog!==dialog)return {ok:false,diagnostic:'The search session changed. Retry the search.'};
      const controls=[];
      for(const control of controlsForQuery(query,profile)){
        const found=discoverControl(dialog,control.key,profile);
        if(!found.input || !found.checkbox)return {ok:false,diagnostic:`Required ${control.key} control not found`};
        controls.push({...found,value:control.value});
      }
      const selected=selectSearchFilters(dialog,controls,profile);
      return selected.ok?{ok:true,dialog,controlsVerified:true}:selected;
    }
    const snapshot = options.fieldSnapshot || {dialog,fields:captureSearchFields(dialog,profile)};
    const cleared = clearSearchFilters(snapshot);
    if (!cleared.ok) return cleared;
    for (const control of controlsForQuery(query, profile)) {
      const found = discoverControl(dialog, control.key, profile);
      const { checkbox, input } = found;
      if (!checkbox || !input) return { ok: false, diagnostic: found.error === 'ambiguous-field' ? `Multiple ${control.key} fields matched; search stopped safely` : `Required ${control.key} control not found` };
      if (!checkbox.checked) checkbox.click();
      setInputValue(input, control.value);
      if (!checkbox.checked) return { ok:false, diagnostic:`${control.key} checkbox did not stay selected` };
      if (String(input.value).trim() !== String(control.value).trim()) return { ok:false, diagnostic:`${control.key} value was not accepted by the form` };
    }
    return { ok: true, dialog, controlsVerified:true };
  }

  const tableSignature = dialog => {
    const table = byTestId(dialog, 'manual-match-search-table');
    return table ? `${table.querySelectorAll('tbody tr').length}|${table.textContent.replace(/\s+/g, ' ').trim()}` : 'missing';
  };
  const resultObservationRoot = dialog => byTestId(dialog, 'manual-match-search-table');
  const isResultActivity = (records,resultRoot) => !!resultRoot && (records || []).some(record => resultRoot.contains?.(record.target) || [...(record.addedNodes || []),...(record.removedNodes || [])].some(node => node===resultRoot || node.matches?.('[data-testid="manual-match-search-table"]') || node.querySelector?.('[data-testid="manual-match-search-table"]')));
  const isVisible = element => {
    if (!element) return false;
    const rects = element.getClientRects?.();
    if (rects && !rects.length) return false;
    const view = element.ownerDocument?.defaultView;
    for (let node = element; node?.nodeType === 1; node = node.parentElement) {
      if (node.hidden || node.getAttribute?.('aria-hidden') === 'true') return false;
      const style = view?.getComputedStyle?.(node);
      if (style && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)) return false;
    }
    return true;
  };

  function extractRows(dialog = findDialog()) {
    const table = byTestId(dialog, 'manual-match-search-table');
    if (!table) return [];
    const headers = [...table.querySelectorAll('thead th')].map(cell => cell.textContent.replace(/\s+/g, ' ').trim());
    const profile = Gsrs?.detectProfile(headers);
    return [...table.querySelectorAll('tbody tr')].filter(row => row.querySelector('td')).map(row => {
      const cells=[...row.querySelectorAll('td')].map(cell => cell.textContent.replace(/\s+/g, ' ').trim());
      return profile === 'storeView' || profile === 'retailSync' ? Gsrs.extractRow(headers,cells,profile) : rowFromCells(cells,headers);
    });
  }

  async function executeSearch(query, options = {}) {
    if (options.isCurrent && !options.isCurrent()) return {status:'incomplete',rows:[],diagnostic:'Source record changed'};
    const prepared = prepareQuery(query, { profile:options.profile,fieldSnapshot:options.fieldSnapshot,session:options.session });
    if (!prepared.ok) return { status: 'incomplete', rows: [], diagnostic: prepared.diagnostic };
    const dialog = prepared.dialog;
    const foundSearch = findSearchButton(dialog);
    if (foundSearch.error) return { status: 'incomplete', rows: [], diagnostic: foundSearch.error };
    const search = foundSearch.button;
    if (query.__pickerSubmitted) return { status:'incomplete', rows:[], diagnostic:'Search was already submitted for this query' };
    query.__pickerSubmitted = true;
    return submitAndWait(dialog, search, options);
  }

  function submitAndWait(dialog,search,options={}) {
    const timeoutMs=options.timeoutMs || 120000,stableMs=options.stableMs || 2500;
    if(options.signal?.aborted)return Promise.resolve({status:'incomplete',rows:[],diagnostic:'Search cancelled'});
    return new Promise(resolve => {
      let finished=false,timer,deadline,pending,observer,before,lastSignature,stableSince=0,sawMutation=false,sawBusy=false,dirty=true;
      const submittedAt=Date.now();
      let observedRoot=resultObservationRoot(dialog);
      const observationOptions={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-busy']};
      const finish=result=>{
        if(finished)return;finished=true;
        clearInterval(timer);clearTimeout(deadline);clearTimeout(pending);observer?.disconnect();
        options.signal?.removeEventListener('abort',onAbort);resolve(result);
      };
      const onAbort=()=>finish({status:'incomplete',rows:[],diagnostic:'Search cancelled'});
      const check=()=>{
        if(finished)return;
        try {
          if(options.signal?.aborted)return onAbort();
          if(options.isCurrent && !options.isCurrent())return finish({status:'incomplete',rows:[],diagnostic:'Source record changed'});
          const live=findDialog();
          if(live!==dialog)return finish({status:'incomplete',rows:[],diagnostic:'Manual Match screen closed or changed during search'});
          const nextRoot=resultObservationRoot(live);
          if(nextRoot!==observedRoot){
            observer?.disconnect();observedRoot=nextRoot;dirty=true;sawMutation=true;stableSince=0;
            if(observer && observedRoot)observer.observe(observedRoot.parentElement || observedRoot,observationOptions);
          }
          if(!nextRoot){stableSince=0;return;}
          const signature=dirty?tableSignature(live):lastSignature;dirty=false;
          const busy=search.disabled || live.getAttribute?.('aria-busy')==='true' || nextRoot.getAttribute?.('aria-busy')==='true' ||
            [...(live.querySelectorAll?.('[aria-busy="true"],.MuiCircularProgress-root,.MuiLinearProgress-root,[role="progressbar"],[data-testid*="loading"],[class*="spinner"],[class*="Spinner"]') || [])].some(isVisible);
          const now=Date.now();
          if(signature!==lastSignature){lastSignature=signature;stableSince=now;}
          if(busy){sawBusy=true;stableSince=0;return;}
          if(!(sawMutation || sawBusy || signature!==before))return;
          if(!stableSince)stableSince=now;
          if(now-stableSince>=stableMs){
            const rows=extractRows(live);
            finish({status:'complete',rows,rowCount:rows.length,completedAt:now,elapsedMs:now-submittedAt,diagnostic:''});
          }
        } catch(error){finish({status:'incomplete',rows:[],diagnostic:'Search could not finish: '+String(error?.message || 'The page changed').split(/[\r\n]/)[0].slice(0,180)});}
      };
      try {
        if(options.isCurrent && !options.isCurrent())return finish({status:'incomplete',rows:[],diagnostic:'Source record changed'});
        before=lastSignature=tableSignature(dialog);
        if(typeof MutationObserver!=='undefined' && observedRoot){
          observer=new MutationObserver(records=>{
            if(!isResultActivity(records,observedRoot))return;
            dirty=true;sawMutation=true;stableSince=0;
            if(pending==null)pending=setTimeout(()=>{pending=null;check();},40);
          });
          observer.observe(observedRoot.parentElement || observedRoot,observationOptions);
        }
        timer=setInterval(()=>{if(!observer)dirty=true;check();},150);
        deadline=setTimeout(()=>{
          const partialRows=extractRows(findDialog() || dialog);
          finish({status:'incomplete',rows:partialRows,rowCount:partialRows.length,partial:partialRows.length>0,elapsedMs:Date.now()-submittedAt,diagnostic:`Result screen did not stabilize within ${Math.round(timeoutMs/1000)} seconds`});
        },timeoutMs);
        options.signal?.addEventListener('abort',onAbort,{once:true});
        search.click();check();
      } catch(error){finish({status:'incomplete',rows:[],diagnostic:'Search could not start: '+String(error?.message || 'The page changed').split(/[\r\n]/)[0].slice(0,180)});}
    });
  }

  function captureFields(profile = 'storeView') {
    const dialog = findDialog();
    if (!dialog) return null;
    const source = Gsrs?.extractFromDocument(document, profile,{includeCandidates:false});
    const identity = source?.source ? Gsrs.sourceSignature(source) : null;
    const fields = captureSearchFields(dialog,profile);
    return { dialog, fields, identity, profile };
  }
  function restoreFields(snapshot) {
    if(!snapshot || findDialog()!==snapshot.dialog)return {ok:true,skipped:true};
    try {
      if(snapshot.identity){
        const current=Gsrs?.extractFromDocument(document,snapshot.profile,{includeCandidates:false});
        if(!current?.source || Gsrs.sourceSignature(current)!==snapshot.identity)return {ok:true,skipped:true};
      }
    }catch{return {ok:false,diagnostic:'The record changed while restoring search fields. Review the form before retrying.'};}
    let failed=false;
    for(const {checkbox,checked} of snapshot.fields){
      try{if(checkbox?.isConnected && checkbox.checked!==checked)checkbox.click();}catch{failed=true;}
    }
    // Restore every value even if one checkbox or input is no longer usable.
    for(const {input,value} of snapshot.fields){
      try{if(input?.isConnected && input.value!==value)setInputValue(input,value);}catch{failed=true;}
    }
    return failed?{ok:false,diagnostic:'Some previous search fields could not be restored. Review the form before retrying.'}:{ok:true};
  }
  async function execute(query,options={}) {
    if(options.signal?.aborted)return {status:'incomplete',rows:[],diagnostic:'Search cancelled'};
    let snapshot,result;
    try {if(!options.session)snapshot=captureFields(options.profile);result=await executeSearch(query,{...options,fieldSnapshot:snapshot});}
    catch(error){result={status:'incomplete',rows:[],diagnostic:'Search could not finish: '+String(error?.message || 'The page changed').split(/[\r\n]/)[0].slice(0,180)};}
    finally {
      try {const restored=options.session?{ok:true}:restoreFields(snapshot);if(restored?.ok===false)result={...result,status:'incomplete',diagnostic:restored.diagnostic};}
      catch {result={...result,status:'incomplete',diagnostic:'Search stopped because the previous field values could not be restored. Review the form before retrying.'};}
    }
    return result;
  }

  return { FIELD_CONTROLS, PROFILE_CONTROLS, controlsForQuery, rowFromCells, findDialog, controlMatchesField, discoverControl, prepareQuery, beginSearchSession, endSearchSession, selectSearchFilters, captureSearchFields, clearSearchFilters, findSearchButton, extractRows, resultObservationRoot, isResultActivity, submitAndWait, setInputValue, captureFields, restoreFields, execute };
});
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.PickerBotLayout=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function buildFullAddress(source={}) { return [source.address,source.city,source.state,source.zip].map(v=>String(v||'').trim()).filter(Boolean).join(', '); }
  function computePanelPlacement(anchor,panel,viewport,margin=12){
    const width=Math.min(panel.width,Math.max(0,viewport.width-margin*2));
    const height=Math.min(panel.height,Math.max(0,viewport.height-margin*2));
    const leftRoom=anchor.left-margin, rightRoom=viewport.width-anchor.right-margin;
    const above=anchor.top-margin, below=viewport.height-anchor.bottom-margin;
    let left,top;
    if (above >= height+10 || below >= height+10) {
      const anchorWidth=anchor.width ?? (anchor.right-anchor.left);
      left=clamp(anchor.left+anchorWidth/2-width/2,margin,viewport.width-width-margin);
      top=above>=height+10?anchor.top-height-10:anchor.bottom+10;
    } else {
      left=rightRoom>=leftRoom?anchor.right+10:anchor.left-width-10;
      left=clamp(left,margin,viewport.width-width-margin);
      const anchorHeight=anchor.height ?? (anchor.bottom-anchor.top);
      top=clamp(anchor.top+anchorHeight/2-height/2,margin,viewport.height-height-margin);
    }
    return {left,top,width,maxHeight:height};
  }
  return {buildFullAddress,computePanelPlacement};
});
(function (root) {
  function create(initialState = {},options = {}) {
    let state = { ...initialState };
    let destroyed = false;
    const listeners = new Set();
    const reportError=error=>{try{options.onError?.(error);}catch{}};
    const notify=listener=>{try{listener(state)?.catch?.(reportError);}catch(error){reportError(error);}};
    const api = {
      get() { return destroyed ? null : state; },
      set(patch) {
        if (destroyed) return null;
        const update=typeof patch === 'function'?patch(state):patch;
        if(!update || Object.keys(update).every(key=>Object.is(state[key],update[key])))return state;
        state={...state,...update};
        listeners.forEach(notify);
        return state;
      },
      subscribe(listener) {
        if (destroyed) return () => {};
        listeners.add(listener);
        notify(listener);
        return () => listeners.delete(listener);
      },
      destroy() { destroyed = true; state = null; listeners.clear(); }
    };
    return api;
  }
  root.PickerBookmarkStore = { create };
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function (root) {
  function create(options = {}) {
    const disposers = [];
    let reporting=false;
    const reportError=error=>{if(reporting)return;reporting=true;try{options.onError?.(error);}catch{}finally{reporting=false;}};
    const guard=fn=>(...args)=>{try{const result=fn(...args);result?.catch?.(reportError);return result;}catch(error){reportError(error);}};
    let disposed = false;
    const add = disposer => {
      if (typeof disposer !== 'function') return disposer;
      if (disposed) disposer(); else disposers.push(disposer);
      return disposer;
    };
    const api = {
      get disposed() { return disposed; },
      add,
      reportError,
      listen(target, type, handler, options) {
        const listener=guard(handler);
        target.addEventListener(type, listener, options);
        add(() => target.removeEventListener(type, listener, options));
        return handler;
      },
      timeout(fn, ms) {
        const id = setTimeout(guard(fn), ms);
        add(() => clearTimeout(id));
        return id;
      },
      frame(fn) {
        const id = requestAnimationFrame(guard(fn));
        add(() => cancelAnimationFrame(id));
        return id;
      },
      observe(observer, target, options) {
        observer.observe(target, options);
        add(() => observer.disconnect());
        return observer;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        while (disposers.length) {
          try { disposers.pop()(); } catch { /* best-effort cleanup */ }
        }
      }
    };
    return api;
  }
  root.PickerBookmarkLifecycle = { create };
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function(root) {
  const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const visible = element => !!element?.getClientRects().length && !element.closest('[hidden],[aria-hidden="true"]');
  const fieldSelector = 'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),textarea';
  function fieldGroup(input) {
    return input.closest('.horizontalPanelMM,.form-group,[role="group"],.MuiGrid-container') || input.parentElement;
  }
  function labels(element) {
    const doc = element.ownerDocument;
    const group = fieldGroup(element);
    // GSRS repeats each ID on the checkbox and text input, so input.labels can be empty.
    const nearby = group && group.querySelectorAll(fieldSelector).length === 1
      ? [...group.querySelectorAll('label,[title],.MuiFormLabel-root')].map(label => label.getAttribute('title') || label.textContent) : [];
    return [element.getAttribute('aria-label'), element.getAttribute('placeholder'), element.getAttribute('name'), element.getAttribute('id'),
      ...(element.labels ? [...element.labels].map(label => label.textContent) : []), ...nearby,
      ...(element.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => doc.getElementById(id)?.textContent)
    ].filter(Boolean).map(norm);
  }
  function findTdField(dialog) {
    const aliases = ['tdlinxstorecode','td','tds','tdlinxnumber','tdlinxnumbers','tdid','tdids','tdnumber','tdnumbers','tdlinx','tdlinxid','tdlinxids','linkstd','tdlinks'];
    const candidates = [...dialog.querySelectorAll(fieldSelector)].filter(visible).map(input => ({input,labels:labels(input).map(label => label.replace(/(?:textfield|input)$/,''))}));
    const exact = candidates.filter(item => item.labels.includes('tdlinxstorecode'));
    const matches = exact.length ? exact : candidates.filter(item => item.labels.some(label => aliases.includes(label)));
    if (matches.length !== 1) return {error:matches.length?'Multiple TDLINX_STORE_CODE fields found':'TDLINX_STORE_CODE field not found'};
    const input = matches[0].input;
    const checkboxes = [...fieldGroup(input).querySelectorAll('input[type="checkbox"]')].filter(visible);
    return {input,checkbox:checkboxes.length === 1 ? checkboxes[0] : null};
  }
  async function execute(ids, options = {}) {
    const Adapter = root.PickerManualMatchAdapter;
    const value = ids.join(',');
    if (!ids.length || ids.length > 5 || ids.some(id => !/^\d+$/.test(id))) return {status:'incomplete',diagnostic:'No valid top TD IDs available',value};
    const dialog = Adapter.findDialog();
    if (!dialog) return {status:'incomplete',diagnostic:'Manual Match dialog not open for ranked TD search',value};
    const snapshot = options.session ? null : Adapter.captureFields(options.profile);
    const current = () => !options.signal?.aborted && (!options.isCurrent || options.isCurrent()) && Adapter.findDialog() === dialog;
    try {
      const field = findTdField(dialog);
      if (field.error) return {status:'incomplete',diagnostic:field.error,value};
      if (!field.checkbox || field.checkbox.disabled) return {status:'incomplete',diagnostic:'TDLINX_STORE_CODE search checkbox not available',value};
      const search = Adapter.findSearchButton(dialog);
      if (search.error) return {status:'incomplete',diagnostic:search.error,value};
      await options.beforeSubmit?.();
      if (!current()) return {status:'incomplete',diagnostic:'Ranked TD search cancelled or source changed',value};
      if(options.session){
        if(options.session.closed || options.session.snapshot.dialog!==dialog)return {status:'incomplete',diagnostic:'The search session changed',value};
        const selected=Adapter.selectSearchFilters(dialog,[{...field,value}],options.profile);
        if(!selected.ok)return {status:'incomplete',diagnostic:selected.diagnostic,value};
      }else{
        const cleared = Adapter.clearSearchFilters(snapshot);
        if (!cleared.ok) return {status:'incomplete',diagnostic:cleared.diagnostic,value};
        if (!field.checkbox.checked) field.checkbox.click();
        if (!field.checkbox.checked) return {status:'incomplete',diagnostic:'TDLINX_STORE_CODE checkbox did not stay selected',value};
        Adapter.setInputValue(field.input,value);
      }
      if (field.input.value !== value) return {status:'incomplete',diagnostic:'TD list was not accepted by TDLINX_STORE_CODE',value};
      if (!current()) return {status:'incomplete',diagnostic:'Ranked TD search cancelled or source changed',value};
      const result = await Adapter.submitAndWait(dialog,search.button,options);
      return {...result,value,tdIds:[...ids]};
    } catch (error) {
      return {status:'incomplete',diagnostic:`Ranked TD search failed: ${error.message}`,value};
    } finally {
      if (!options.session && (!options.isCurrent || options.isCurrent())) {
        const restored=Adapter.restoreFields(snapshot);
        if(restored?.ok===false)return {status:'incomplete',value,diagnostic:restored.diagnostic};
      }
    }
  }
  root.PickerBookmarkLinks = {findTdField,execute};
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function (root) {
  function create(options) {
    const doc = options.document;
    const win = options.window;
    const store = options.store;
    const lifecycle = options.lifecycle;
    const Engine = root.PickerDuplicateEngine;
    const Gsrs = root.PickerGsrsTableAdapter;
    const Adapter = root.PickerManualMatchAdapter;
    const Runner = root.PickerRunController;
    let runner = null;
    let runBusy = false;
    let searchSession = null;
    let extraction = null;
    let destroyed = false;
    let revision = 0;
    let completionAborter = null;
    let paused = false;
    let continueResolve = null;
    const queryTimeoutMs = 120000, stableMs = 2500, safetyDelayMs = 900;
    const waitBeforeFinalSearch = signal => new Promise(resolve => {
      if(signal.aborted){resolve(false);return;}
      const finish = ready => {clearTimeout(timer);signal.removeEventListener('abort',onAbort);resolve(ready);};
      const onAbort = () => finish(false);
      const timer = setTimeout(() => finish(true),safetyDelayMs);
      signal.addEventListener('abort',onAbort,{once:true});
    });
    const waitForContinue = () => paused ? new Promise(resolve => { continueResolve = resolve; }) : Promise.resolve();
    function clearPause() { paused = false; continueResolve?.(); continueResolve = null; }
    const signature = found => JSON.stringify([found?.profile, found?.source || null]);
    function invalidate() {
      revision++;
      clearPause();
      completionAborter?.abort();
      runner?.cancel?.();
      runner = null;
    }
    function readSource(includeCandidates = true) {
      try {
        const profile = extraction?.profile || 'storeView';
        let found = Gsrs.extractFromDocument(doc,profile,{includeCandidates});
        if (found?.error === 'profile-mismatch') found = Gsrs.extractFromDocument(doc,found.detectedProfile || (profile==='storeView'?'retailSync':'storeView'),{includeCandidates});
        return found?.error || found?.source ? found : {error:'source-read-failed',diagnostic:'The current record is incomplete. Refresh the Manual screen and retry.'};
      } catch { return {error:'source-read-failed',diagnostic:'The current record could not be read. Refresh the Manual screen and retry.'}; }
    }
    function refresh() {
      if (destroyed || navigation) return;
      const found = readSource(false);
      if (found.error) {
        if (extraction || store.get()?.source) scan(found);
      } else if (signature(found) !== signature(extraction)) scan();
    }
    // Monitor a record transition only after the user activates Next/Previous Record.
    let navigation = null;
    function stopNavigation() {
      if(!navigation)return;
      navigation.observer?.disconnect();
      win.clearTimeout(navigation.pending);
      win.clearTimeout(navigation.deadline);
      navigation=null;
    }
    function onRecordNavigation(event) {
      const target=event.target?.closest?.('[title="Next Record"],[title="Previous Record"],.forwardIconStyleMM,.backIconStyleMM,[aria-label="Next Record"],[aria-label="Previous Record"]');
      if(!target || target.disabled || target.getAttribute?.('aria-disabled')==='true')return;
      if(!target.closest?.('.modal-content-cls'))return;
      stopNavigation();
      const previous=signature(extraction);
      invalidate();
      // Navigation owns the form now: discard the previous record's restoration snapshot.
      if(searchSession)searchSession.closed=true;
      searchSession=null;
      extraction=null;
      store.set({status:'waiting',source:null,results:[],initialCandidates:[],initialCandidateCount:0,sourceRowCount:0,searchGroup:null,diagnosticCode:'',observations:[],plan:[],tdIds:[],linksSearch:null,activeQuery:null,progress:0,total:0,diagnostic:'Waiting for the selected record to load...'});
      const transition={observer:null,pending:null,deadline:null};
      navigation=transition;
      const check=()=>{
        transition.pending=null;
        if(destroyed || navigation!==transition)return;
        const found=readSource(false);
        if(found?.error || signature(found)===previous)return;
        stopNavigation();scan(found);
      };
      if(win.MutationObserver && doc.documentElement){
        transition.observer=new win.MutationObserver(records=>{
          if(navigation!==transition || transition.pending!=null)return;
          const relevant=records.some(record=>{
            const element=record.target.nodeType===1?record.target:record.target.parentElement;
            if(element?.closest?.('[data-testid="manual-match-search-table"],.horizontalPanelMM,#picker-bookmark-v1-host'))return false;
            return !!element?.closest?.('[data-testid="manual-match-table"]') || [...(record.addedNodes || [])].some(node=>node.matches?.('[data-testid="manual-match-table"]') || node.querySelector?.('[data-testid="manual-match-table"]'));
          });
          if(relevant)transition.pending=win.setTimeout(check,100);
        });
        transition.observer.observe(doc.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','aria-selected','data-selected']});
      }
      transition.pending=win.setTimeout(check,100);
      transition.deadline=win.setTimeout(()=>{
        if(navigation!==transition)return;
        stopNavigation();
        store.set({status:'incomplete',source:null,diagnostic:'The next record did not finish loading. Wait for the page, then activate Picker again.'});
      },queryTimeoutMs);
    }
    if(lifecycle.listen && doc.addEventListener)lifecycle.listen(doc,'click',onRecordNavigation,true);
    lifecycle.add?.(stopNavigation);

    function scan(found = readSource()) {
      if (destroyed) return { error: 'bookmark-destroyed' };
      let normalized;
      if(!found?.error){try{normalized=Engine.normalizeSource?Engine.normalizeSource(found.source):{...found.source,zip:Engine.normalizeZip(found.source.zip)};}catch{found={error:'source-read-failed',diagnostic:'The current record could not be prepared. Refresh the Manual screen and retry.'};}}
      invalidate();
      extraction = null;
      if (found?.error) {
        store.set({ status: 'error', diagnostic: found.diagnostic || 'You need to be in the Manual screen to activate me.', diagnosticCode: found.error, source: null, results: [], resultsReady:false, searchGroup: null, linksSearch: null, tdIds: [], initialCandidates: [], observations: [], plan: [], progress: 0, total: 0, activeQuery: null });
        return found;
      }
      extraction = found;
      store.set({ status: 'ready', profile: found.profile, source: normalized, initialCandidates: found.candidates || [], sourceRowCount: found.sourceRowCount, initialCandidateCount: found.initialCandidateCount, results: [], resultsReady:false, searchGroup: null, linksSearch: null, tdIds: [], observations: [], plan: [], progress: 0, total: 0, activeQuery: null, diagnostic: '', diagnosticCode: '' });
      return found;
    }

    async function runChecks(group = 'all', retryIncomplete = false) {
      if(navigation)return {status:'incomplete',observations:[],diagnostic:'Wait for the selected record to load before searching.'};
      let current, plan, previousCaptures=[], pendingPlan;
      if(retryIncomplete){
        const existing=store.get() || {};
        const found=readSource(false);
        if(found?.error || !existing.source || existing.searchGroup!==group || signature(found)!==signature(extraction)){
          scan(found);
          return {status:'incomplete',observations:[],diagnostic:'The source record changed. Its previous captures were cleared; start a fresh search.'};
        }
        current=existing;
        plan=Array.isArray(existing.plan)?existing.plan:Engine.createSearchPlan(existing.source);
        previousCaptures=(existing.observations||[]).filter(item=>item.status==='complete');
        const completedIds=new Set(previousCaptures.map(item=>item.queryId));
        pendingPlan=plan.filter(query=>!completedIds.has(query.id));
      }else{
        // Existing table rows may belong to a previous search. Start with source data only.
        scan(readSource(false));
        current=store.get();
      }
      const runRevision = revision;
      if (!current?.source) return { status: 'error', observations: [], diagnostic: current?.diagnostic || 'Source table not found' };
      if(!retryIncomplete){
        store.set({searchGroup:group});
        const groups = { banner: ['banner-exact-zip','banner-city','banner-wildcard-zip'], bannerState: ['banner-state'], address: ['address-city','address-state','address-zip','address-door'], phone: ['phone'], store: ['store-banner'] };
        plan = Engine.createSearchPlan(current.source).filter(query => group === 'all' || groups[group]?.includes(query.type));
        pendingPlan=plan;
      }
      if (!plan.length) {
        const result = { status: 'incomplete', observations: [], progress: 0, total: 0, diagnostic: 'Not enough source data to create searches' };
        store.set(result);
        return result;
      }
      if(!pendingPlan.length&&retryIncomplete){
        const result={...current,status:'incomplete',observations:previousCaptures,plan,progress:plan.length,total:plan.length,diagnostic:current.diagnostic||'All planned searches are already complete.'};
        store.set(result);return result;
      }
      store.set({searchGroup:group,plan,observations:previousCaptures,results:[],resultsReady:false,activeQuery:null,progress:previousCaptures.length,total:plan.length});
      if(!pendingPlan.length)return {status:'completed',observations:previousCaptures,plan,progress:plan.length,total:plan.length};
      searchSession=Adapter.beginSearchSession?.(current.profile) || null;
      if(searchSession?.ok===false){
        const result={status:'incomplete',observations:previousCaptures,results:[],plan,searchGroup:group,progress:previousCaptures.length,total:plan.length,activeQuery:null,diagnostic:searchSession.diagnostic};
        store.set(result);return result;
      }
      runner = Runner.createRunController({
        adapter: (query, runOptions) => Adapter.execute(query, { ...runOptions, session:searchSession, timeoutMs: queryTimeoutMs-5000, stableMs, profile: current.profile, isCurrent:() => { refresh(); return !destroyed && revision === runRevision; } }),
        onState: state => {
          if (!destroyed && runRevision === revision) {
            const merged={...state,observations:[...previousCaptures,...(state.observations||[])],progress:previousCaptures.length+(state.progress||0),total:plan.length,plan,searchGroup:group};
            store.set(merged.status === 'completed' ? {...merged,status:'running'} : merged);
          }
        },
        queryTimeoutMs,
        runTimeoutMs: plan.length * queryTimeoutMs + Math.max(0,plan.length-1) * safetyDelayMs + 5000,
        safetyDelayMs,
        stopOnIncomplete: true
      });
      let runResult = await runner.start(pendingPlan);
      refresh();
      if (destroyed || runRevision !== revision) return { status: 'cancelled', observations: [], results: [] };
      runResult={...runResult,observations:[...previousCaptures,...(runResult.observations||[])],progress:previousCaptures.length+(runResult.progress||0),total:plan.length};
      const currentQueryIds = new Set(plan.map(query => query.id));
      const allSearchesComplete=runResult.status==='completed'&&runResult.observations.length===plan.length&&runResult.observations.every(observation=>observation.status==='complete');
      const searched = (allSearchesComplete ? runResult.observations : [])
        .filter(observation => observation.status === 'complete' && currentQueryIds.has(observation.queryId))
        .flatMap(observation => (observation.rows || []).map(candidate => ({ queryId: observation.queryId, candidate })));
      const results = allSearchesComplete ? Engine.consolidateCandidates(current.source, searched) : [];
      const tdIds = allSearchesComplete && group === 'all' && Engine.getTopTdIds ? Engine.getTopTdIds(results) : [];
      let linksSearch = null;
      if (group === 'all' && runResult.status === 'completed' && tdIds.length) {
        const aborter = new AbortController();
        completionAborter = aborter;
        store.set({status:'waiting',results,resultsReady:allSearchesComplete,tdIds,activeQuery:{type:'links',label:`Reviewing links for the top ${tdIds.length} matches...`},progress:plan.length,total:plan.length+1});
        try {
          if(await waitBeforeFinalSearch(aborter.signal)){
            linksSearch = await root.PickerBookmarkLinks.execute(tdIds,{profile:current.profile,session:searchSession,signal:aborter.signal,timeoutMs:queryTimeoutMs,stableMs,beforeSubmit:waitForContinue,
              isCurrent:() => { refresh(); return !destroyed && revision === runRevision; }});
          }else linksSearch = {status:'cancelled',diagnostic:'Search stopped before the final TD request'};
          await waitForContinue();
        } finally { if(completionAborter === aborter)completionAborter = null; }
        if (aborter.signal.aborted && linksSearch) linksSearch = {...linksSearch,status:'cancelled'};
        refresh();
        if (destroyed || runRevision !== revision) return {status:'cancelled',observations:[],results:[]};
      }
      const linksIncomplete = linksSearch && linksSearch.status !== 'complete';
      const result = { ...runResult, searchGroup:group, plan, results, resultsReady:allSearchesComplete, linksSearch, tdIds, activeQuery: null,
        ...(linksSearch ? {status:linksSearch.status==='cancelled'?'cancelled':linksIncomplete?'incomplete':'completed',progress:plan.length+(linksIncomplete?0:1),total:plan.length+1,
          diagnostic:linksIncomplete ? `Ranked results saved. Final Links search incomplete: ${linksSearch.diagnostic || 'Search did not finish'}. TDs: ${tdIds.join(',')}` : `Top ${tdIds.length} TDs searched in Links: ${tdIds.join(',')}`} : {}) };
      store.set(result);
      runner = null;
      return result;
    }

    async function run(group = 'all', retryIncomplete = false) {
      if (destroyed) return {status:'cancelled',observations:[],results:[]};
      if (runBusy) return {status:'busy',diagnostic:'A search is already running. Use Pause or Stop before starting another.'};
      runBusy=true;
      let runRevision=revision;
      let completedResult;
      try {
        const pending=runChecks(group,retryIncomplete);
        runRevision=revision;
        completedResult=await pending;return completedResult;
      } catch (error) {
        completionAborter?.abort(); runner?.cancel?.();
        if(destroyed || revision!==runRevision)return {status:'cancelled',observations:[],results:[]};
        const current=store.get() || {};
        const message=String(error?.message || 'Unexpected search failure').split(/[\r\n]/)[0].slice(0,180);
        const result={status:'incomplete',observations:current.observations || [],results:current.results || [],activeQuery:null,diagnostic:`Search stopped safely: ${message}. Retry the search.`};
        completedResult=result;store.set(result); return result;
      } finally {
        let restored;
        try{restored=Adapter.endSearchSession?.(searchSession);}catch{restored={ok:false,diagnostic:'Some previous search fields could not be restored. Review the form.'};}
        searchSession=null;
        if(restored?.ok===false && !destroyed && revision===runRevision){
          const patch={status:'incomplete',activeQuery:null,diagnostic:restored.diagnostic};
          if(completedResult)Object.assign(completedResult,patch);
          store.set(patch);
        }
        clearPause();runner=null;completionAborter=null;runBusy=false;
      }
    }

    async function searchTd(tdId) {
      if (destroyed) return {status:'cancelled',diagnostic:'Picker has been closed.'};
      if (runBusy) return {status:'busy',diagnostic:'Wait for the current search to finish before searching a TD.'};
      const id=String(tdId || '').trim();
      const current=store.get() || {};
      const exists=(current.results||[]).some(item=>String((item.candidate||item).slId||'').trim()===id);
      if (!/^\d+$/.test(id) || !exists || current.resultsReady!==true) return {status:'incomplete',diagnostic:'This TD is not available in the completed ranked results.'};
      const found=readSource(false);
      if(found?.error || signature(found)!==signature(extraction)){
        scan(found);
        return {status:'incomplete',diagnostic:'The source record changed. Run checks again before searching this TD.'};
      }
      runBusy=true;
      const searchRevision=revision;
      const aborter=new AbortController();
      completionAborter=aborter;
      store.set({status:'waiting',activeQuery:{type:'links',label:`Searching TD ${id} in Links…`},tdSearchResult:null,diagnostic:`Searching TD ${id} in the Manual Match TD field. Other search filters are cleared.`});
      let result;
      try {
        result=await root.PickerBookmarkLinks.execute([id],{profile:extraction?.profile,signal:aborter.signal,timeoutMs:queryTimeoutMs,stableMs,beforeSubmit:waitForContinue,
          isCurrent:()=>{refresh();return !destroyed && revision===searchRevision;}});
        await waitForContinue();
        if(destroyed || revision!==searchRevision)return {status:'cancelled',diagnostic:'The source record changed during the TD search.'};
        const status=result.status==='complete'?'completed':result.status==='cancelled'?'cancelled':'incomplete';
        store.set({status,activeQuery:null,tdSearchResult:{tdId:id,...result},diagnostic:status==='completed'?`TD ${id} search completed in Links.`:result.diagnostic||`TD ${id} search did not complete.`});
        return result;
      } catch(error) {
        if(destroyed || revision!==searchRevision)return {status:'cancelled',diagnostic:'The source record changed during the TD search.'};
        const failed={status:'incomplete',diagnostic:`TD ${id} search failed: ${String(error?.message||'Unexpected error').split(/[\r\n]/)[0].slice(0,160)}`};
        store.set({status:'incomplete',activeQuery:null,tdSearchResult:{tdId:id,...failed},diagnostic:failed.diagnostic});
        return failed;
      } finally {
        clearPause();
        if(completionAborter===aborter)completionAborter=null;
        runBusy=false;
      }
    }

    function cancel() { clearPause(); runner?.cancel?.(); completionAborter?.abort(); }
    function pause() { if (!runner?.isActive?.() && !completionAborter) return; paused = true; runner?.pause?.(); store.set({status:'paused'}); }
    function resume() { if (!paused) return; clearPause(); runner?.resume?.(); store.set({status:completionAborter?'waiting':'running'}); }
    function openExternal(url) {
      try { return !!win.open(url, '_blank', 'noopener,noreferrer'); } catch { return false; }
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      clearPause();
      completionAborter?.abort();
      runner?.cancel?.();
      runner = null;
      lifecycle.dispose();
      store.destroy();
    }
    return { scan, refresh, run, searchTd, pause, resume, cancel, openExternal, destroy };
  }
  root.PickerBookmarkController = { create };
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function(root){
  root.PickerBookmarkRobot = {"css": "    .robot-svg {\n      overflow: visible;\n      cursor: grab;\n      touch-action: none;\n    }\n    .robot-svg:active {\n      cursor: grabbing;\n    }\n\n    \n    #bot-root {\n      transform-origin: 120px 150px;\n      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);\n    }\n    #bot-hover-wrap {\n      transform-origin: 120px 150px;\n    }\n    #bot-head-group {\n      transform-origin: 120px 112px;\n      transition: transform 0.3s ease;\n    }\n    #bot-torso-group {\n      transform-origin: 120px 168px;\n      transition: transform 0.3s ease;\n    }\n    #bot-arm-left {\n      transform-origin: 78px 146px;\n      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);\n    }\n    #bot-arm-right {\n      transform-origin: 162px 146px;\n      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);\n    }\n    #bot-leg-left {\n      transform-origin: 104px 202px;\n      transition: transform 0.25s ease;\n    }\n    #bot-leg-right {\n      transform-origin: 136px 202px;\n      transition: transform 0.25s ease;\n    }\n    #bot-eyes-group {\n      transform-origin: 120px 88px;\n    }\n    .eye-blink-lid {\n      transform-origin: center;\n      transform-box: fill-box;\n    }\n    #bot-shadow {\n      transform-origin: 120px 245px;\n      transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);\n    }\n    #antenna-orb {\n      transform-origin: 120px 26px;\n    }\n    #antenna-stem {\n      transform-origin: 120px 54px;\n    }\n    #thinking-ring {\n      transform-origin: 120px 88px;\n      opacity: 0;\n      transition: opacity 0.25s ease;\n    }\n    #search-magnifier {\n      transform-origin: 120px 88px;\n      opacity: 0;\n      transition: opacity 0.25s ease;\n    }\n    #celebrate-group {\n      opacity: 0;\n      pointer-events: none;\n    }\n    #drag-pin-halo {\n      transform-origin: 120px 245px;\n      opacity: 0;\n      transition: opacity 0.2s ease;\n    }\n\n    \n    @keyframes botFloat {\n      0%, 100% { transform: translateY(0px); }\n      50% { transform: translateY(-7px); }\n    }\n    @keyframes shadowPulse {\n      0%, 100% { transform: scale(1); opacity: 0.45; }\n      50% { transform: scale(0.84); opacity: 0.28; }\n    }\n    @keyframes naturalBlink {\n      0%, 44%, 48%, 92%, 96%, 100% { transform: scaleY(1); }\n      46%, 94% { transform: scaleY(0.06); }\n    }\n    @keyframes antennaPulse {\n      0%, 100% { filter: drop-shadow(0 0 4px #38bdf8); transform: scale(1); }\n      50% { filter: drop-shadow(0 0 12px #38bdf8); transform: scale(1.14); }\n    }\n\n    .state-idle #bot-hover-wrap {\n      animation: botFloat calc(3.2s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-idle #bot-shadow {\n      animation: shadowPulse calc(3.2s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-idle .eye-pupil {\n      animation: naturalBlink calc(4.5s / var(--anim-speed)) ease-in-out infinite;\n      transform-origin: center;\n      transform-box: fill-box;\n    }\n    .state-idle #antenna-orb {\n      animation: antennaPulse calc(2.4s / var(--anim-speed)) ease-in-out infinite;\n    }\n\n    \n    @keyframes deliberateBlink {\n      0%, 18%, 36%, 100% { transform: scaleY(1); }\n      9%, 27% { transform: scaleY(0.05); }\n    }\n    @keyframes headNodBlink {\n      0%, 100% { transform: translateY(0) rotate(0deg); }\n      20% { transform: translateY(2px) rotate(-2deg); }\n      45% { transform: translateY(-1px) rotate(1.5deg); }\n    }\n    .state-blinking #bot-hover-wrap {\n      animation: botFloat calc(2.6s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-blinking .eye-pupil {\n      animation: deliberateBlink calc(1.3s / var(--anim-speed)) ease-in-out infinite;\n      transform-origin: center;\n      transform-box: fill-box;\n    }\n    .state-blinking #bot-head-group {\n      animation: headNodBlink calc(1.3s / var(--anim-speed)) ease-in-out infinite;\n    }\n\n    \n    @keyframes armWaveRight {\n      0%, 100% { transform: rotate(-115deg); }\n      25% { transform: rotate(-148deg); }\n      50% { transform: rotate(-108deg); }\n      75% { transform: rotate(-145deg); }\n    }\n    @keyframes armCounterLeft {\n      0%, 100% { transform: rotate(10deg); }\n      50% { transform: rotate(22deg); }\n    }\n    @keyframes headTiltWave {\n      0%, 100% { transform: rotate(5deg) translateY(-2px); }\n      50% { transform: rotate(9deg) translateY(-4px); }\n    }\n    .state-waving #bot-hover-wrap {\n      animation: botFloat calc(2.2s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-waving #bot-arm-right {\n      animation: armWaveRight calc(1.1s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-waving #bot-arm-left {\n      animation: armCounterLeft calc(1.1s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-waving #bot-head-group {\n      animation: headTiltWave calc(1.1s / var(--anim-speed)) ease-in-out infinite;\n    }\n\n    \n    @keyframes headThinkScan {\n      0%, 100% { transform: rotate(-5deg) translateX(-3px); }\n      50% { transform: rotate(5deg) translateX(3px); }\n    }\n    @keyframes eyesScanLeftRight {\n      0%, 100% { transform: translateX(-7px) translateY(-2px); }\n      50% { transform: translateX(7px) translateY(-2px); }\n    }\n    @keyframes armThinkPose {\n      0%, 100% { transform: rotate(-68deg) translateX(4px); }\n      50% { transform: rotate(-76deg) translateX(4px); }\n    }\n    @keyframes radarSpin {\n      0% { transform: rotate(0deg); }\n      100% { transform: rotate(360deg); }\n    }\n    @keyframes antennaBeacon {\n      0%, 100% { fill: #fbbf24; filter: drop-shadow(0 0 14px #f59e0b); transform: scale(1.25); }\n      50% { fill: #38bdf8; filter: drop-shadow(0 0 6px #38bdf8); transform: scale(0.95); }\n    }\n    @keyframes searchWaveExpand {\n      0% { r: 6px; opacity: 0.9; stroke-width: 3px; }\n      100% { r: 44px; opacity: 0; stroke-width: 0.5px; }\n    }\n\n    .state-thinking #bot-hover-wrap {\n      animation: botFloat calc(2s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-thinking #bot-head-group {\n      animation: headThinkScan calc(1.8s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-thinking #bot-eyes-group {\n      animation: eyesScanLeftRight calc(0.9s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-thinking #bot-arm-left {\n      animation: armThinkPose calc(1.4s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-thinking #thinking-ring {\n      opacity: 1;\n      animation: radarSpin calc(2.2s / var(--anim-speed)) linear infinite;\n    }\n    .state-thinking #antenna-orb {\n      animation: antennaBeacon calc(0.65s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-thinking .beacon-wave-1 {\n      animation: searchWaveExpand calc(1.4s / var(--anim-speed)) ease-out infinite;\n    }\n    .state-thinking .beacon-wave-2 {\n      animation: searchWaveExpand calc(1.4s / var(--anim-speed)) ease-out infinite;\n      animation-delay: calc(0.7s / var(--anim-speed));\n    }\n\n    \n    @keyframes celebrateJump {\n      0%, 100% { transform: translateY(0px) scaleY(0.96) scaleX(1.03); }\n      35% { transform: translateY(-28px) scaleY(1.05) scaleX(0.97) rotate(-3deg); }\n      65% { transform: translateY(-24px) scaleY(1.03) scaleX(0.98) rotate(3deg); }\n    }\n    @keyframes celebrateShadow {\n      0%, 100% { transform: scale(1.08); opacity: 0.55; }\n      45% { transform: scale(0.55); opacity: 0.18; }\n    }\n    @keyframes celebrateArmLeft {\n      0%, 100% { transform: rotate(125deg); }\n      50% { transform: rotate(155deg); }\n    }\n    @keyframes celebrateArmRight {\n      0%, 100% { transform: rotate(-125deg); }\n      50% { transform: rotate(-155deg); }\n    }\n    @keyframes celebrateLegLeft {\n      0%, 100% { transform: rotate(0deg); }\n      45% { transform: rotate(24deg) translateY(-4px); }\n    }\n    @keyframes celebrateLegRight {\n      0%, 100% { transform: rotate(0deg); }\n      45% { transform: rotate(-24deg) translateY(-4px); }\n    }\n    @keyframes confettiBurst {\n      0% { transform: translateY(8px) scale(0.4); opacity: 0; }\n      25% { opacity: 1; }\n      80% { opacity: 1; }\n      100% { transform: translateY(-38px) scale(1.15) rotate(25deg); opacity: 0; }\n    }\n\n    .state-celebrating #bot-hover-wrap {\n      animation: celebrateJump calc(0.78s / var(--anim-speed)) cubic-bezier(0.28, 0.84, 0.42, 1) infinite;\n    }\n    .state-celebrating #bot-shadow {\n      animation: celebrateShadow calc(0.78s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-celebrating #bot-arm-left {\n      animation: celebrateArmLeft calc(0.4s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-celebrating #bot-arm-right {\n      animation: celebrateArmRight calc(0.4s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-celebrating #bot-leg-left {\n      animation: celebrateLegLeft calc(0.78s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-celebrating #bot-leg-right {\n      animation: celebrateLegRight calc(0.78s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-celebrating #celebrate-group {\n      opacity: 1;\n      animation: confettiBurst calc(0.95s / var(--anim-speed)) ease-out infinite;\n      transform-origin: 120px 90px;\n    }\n\n    \n    @keyframes dangleBody {\n      0%, 100% { transform: translateY(-26px) rotate(calc(var(--tilt-deg) - 4deg)); }\n      50% { transform: translateY(-30px) rotate(calc(var(--tilt-deg) + 4deg)); }\n    }\n    @keyframes flailArmLeft {\n      0%, 100% { transform: rotate(138deg); }\n      50% { transform: rotate(168deg); }\n    }\n    @keyframes flailArmRight {\n      0%, 100% { transform: rotate(-168deg); }\n      50% { transform: rotate(-138deg); }\n    }\n    @keyframes dangleLegLeft {\n      0%, 100% { transform: rotate(22deg) translateY(3px); }\n      50% { transform: rotate(-18deg) translateY(1px); }\n    }\n    @keyframes dangleLegRight {\n      0%, 100% { transform: rotate(-18deg) translateY(1px); }\n      50% { transform: rotate(22deg) translateY(3px); }\n    }\n    @keyframes mapTargetPulse {\n      0%, 100% { transform: scale(1); opacity: 0.85; }\n      50% { transform: scale(1.18); opacity: 0.45; }\n    }\n\n    .state-dragging #bot-hover-wrap {\n      animation: dangleBody calc(0.42s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-dragging #bot-head-group {\n      transform: translateY(-6px);\n    }\n    .state-dragging #bot-arm-left {\n      animation: flailArmLeft calc(0.26s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-dragging #bot-arm-right {\n      animation: flailArmRight calc(0.26s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-dragging #bot-leg-left {\n      animation: dangleLegLeft calc(0.24s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-dragging #bot-leg-right {\n      animation: dangleLegRight calc(0.24s / var(--anim-speed)) ease-in-out infinite;\n    }\n    .state-dragging #bot-shadow {\n      transform: scale(0.48);\n      opacity: 0.25;\n    }\n    .state-dragging #drag-pin-halo {\n      opacity: 1;\n      animation: mapTargetPulse 0.8s ease-in-out infinite;\n    }\n\n    \n    @keyframes dropSquashBounce {\n      0% { transform: translateY(-28px) scaleX(0.9) scaleY(1.12); }\n      35% { transform: translateY(10px) scaleX(1.18) scaleY(0.82); }\n      62% { transform: translateY(-10px) scaleX(0.95) scaleY(1.06); }\n      82% { transform: translateY(3px) scaleX(1.04) scaleY(0.97); }\n      100% { transform: translateY(0px) scaleX(1) scaleY(1); }\n    }\n    @keyframes dropRipple {\n      0% { r: 8px; opacity: 0.95; stroke-width: 4px; }\n      100% { r: 65px; opacity: 0; stroke-width: 1px; }\n    }\n    .state-landing #bot-hover-wrap {\n      animation: dropSquashBounce 0.58s cubic-bezier(0.22, 1, 0.36, 1) forwards;\n    }\n    .state-landing #landing-ripple {\n      animation: dropRipple 0.6s ease-out forwards;\n    }\n\n    \n    #kill-burst-group {\n      opacity: 0;\n      pointer-events: none;\n      transform-origin: 120px 150px;\n    }\n    #chest-core-ring {\n      transition: stroke 0.2s ease, fill 0.2s ease;\n    }\n    #chest-core-inner {\n      transform-origin: 120px 160px;\n    }\n\n    @keyframes killRedOverload {\n      0% {\n        filter: drop-shadow(0 0 0px #ef4444);\n        transform: translate(0, 0) scale(1);\n      }\n      10% {\n        filter: drop-shadow(0 0 12px #ef4444) drop-shadow(0 0 22px #dc2626);\n        transform: translate(-5px, 2px) scale(1.03);\n      }\n      20% {\n        filter: drop-shadow(0 0 18px #ef4444) drop-shadow(0 0 32px #dc2626);\n        transform: translate(5px, -3px) scale(0.98);\n      }\n      30% {\n        filter: drop-shadow(0 0 26px #ff0000) drop-shadow(0 0 46px #ef4444);\n        transform: translate(-7px, -2px) scale(1.08);\n      }\n      38% {\n        filter: drop-shadow(0 0 38px #ffffff) drop-shadow(0 0 65px #ef4444);\n        transform: translate(6px, 3px) scale(1.15);\n      }\n      45%, 85% {\n        filter: drop-shadow(0 0 30px #ef4444);\n        transform: translate(0, 0) scale(1);\n      }\n      100% {\n        filter: drop-shadow(0 0 0px #ef4444);\n        transform: translate(0, 0) scale(1);\n      }\n    }\n\n    @keyframes burstHeadFly {\n      0%, 36% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }\n      40% { transform: translate(-2px, -8px) rotate(-6deg) scale(1.05); opacity: 1; }\n      72% { transform: translate(-28px, -88px) rotate(-42deg) scale(0.75); opacity: 0; }\n      88% { transform: translate(0, -15px) rotate(0deg) scale(0.85); opacity: 0; }\n      100% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }\n    }\n\n    @keyframes burstTorsoShatter {\n      0%, 36% { transform: scale(1) rotate(0deg); opacity: 1; }\n      41% { transform: scale(1.24) rotate(5deg); opacity: 1; }\n      68% { transform: scale(0.2) rotate(18deg); opacity: 0; }\n      88% { transform: scale(0.85) rotate(0deg); opacity: 0; }\n      100% { transform: scale(1) rotate(0deg); opacity: 1; }\n    }\n\n    @keyframes burstArmLeftFly {\n      0%, 36% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n      72% { transform: translate(-86px, -34px) rotate(-135deg) scale(0.7); opacity: 0; }\n      88% { transform: translate(0, 0) rotate(0deg); opacity: 0; }\n      100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n    }\n\n    @keyframes burstArmRightFly {\n      0%, 36% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n      72% { transform: translate(86px, -38px) rotate(135deg) scale(0.7); opacity: 0; }\n      88% { transform: translate(0, 0) rotate(0deg); opacity: 0; }\n      100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n    }\n\n    @keyframes burstLegLeftFly {\n      0%, 36% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n      72% { transform: translate(-52px, 54px) rotate(-75deg) scale(0.7); opacity: 0; }\n      88% { transform: translate(0, 0) rotate(0deg); opacity: 0; }\n      100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n    }\n\n    @keyframes burstLegRightFly {\n      0%, 36% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n      72% { transform: translate(52px, 54px) rotate(75deg) scale(0.7); opacity: 0; }\n      88% { transform: translate(0, 0) rotate(0deg); opacity: 0; }\n      100% { transform: translate(0, 0) rotate(0deg); opacity: 1; }\n    }\n\n    @keyframes coreCriticalPulse {\n      0%, 100% { fill: #ef4444; transform: scale(1); }\n      20% { fill: #ffffff; transform: scale(1.65); }\n      36% { fill: #ef4444; transform: scale(2.3); }\n      45%, 85% { fill: #ef4444; transform: scale(0); }\n    }\n\n    @keyframes shockwaveBlast {\n      0%, 35% { transform: scale(0.1); opacity: 0; }\n      40% { transform: scale(0.35); opacity: 1; }\n      74% { transform: scale(1.75); opacity: 0; }\n      100% { transform: scale(1.8); opacity: 0; }\n    }\n\n    @keyframes killShadowFade {\n      0%, 35% { transform: scale(1.15); opacity: 0.65; }\n      42% { transform: scale(1.9); opacity: 0.85; }\n      72%, 88% { transform: scale(0.2); opacity: 0.08; }\n      100% { transform: scale(1); opacity: 0.45; }\n    }\n\n    .state-killing #bot-hover-wrap {\n      animation: killRedOverload calc(2.1s / var(--anim-speed)) cubic-bezier(0.36, 0.07, 0.19, 0.97) infinite;\n    }\n    .state-killing #bot-head-group {\n      animation: burstHeadFly calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #bot-torso-group {\n      animation: burstTorsoShatter calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #bot-arm-left {\n      animation: burstArmLeftFly calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #bot-arm-right {\n      animation: burstArmRightFly calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #bot-leg-left {\n      animation: burstLegLeftFly calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #bot-leg-right {\n      animation: burstLegRightFly calc(2.1s / var(--anim-speed)) cubic-bezier(0.16, 1, 0.3, 1) infinite;\n    }\n    .state-killing #chest-core-ring {\n      stroke: #ef4444;\n    }\n    .state-killing #chest-core-inner {\n      animation: coreCriticalPulse calc(2.1s / var(--anim-speed)) ease-out infinite;\n    }\n    .state-killing #antenna-orb {\n      fill: #ef4444;\n      filter: drop-shadow(0 0 16px #ef4444);\n    }\n    .state-killing #kill-burst-group {\n      animation: shockwaveBlast calc(2.1s / var(--anim-speed)) ease-out infinite;\n    }\n    .state-killing #bot-shadow {\n      animation: killShadowFade calc(2.1s / var(--anim-speed)) ease-out infinite;\n    }\n\n    \n    .expr-normal, .expr-happy, .expr-shocked, .expr-thinking, .expr-dead {\n      opacity: 0;\n      transition: opacity 0.18s ease;\n    }\n    .state-idle .expr-normal,\n    .state-blinking .expr-normal {\n      opacity: 1;\n    }\n    .state-waving .expr-happy,\n    .state-celebrating .expr-happy,\n    .state-landing .expr-happy {\n      opacity: 1;\n    }\n    .state-thinking .expr-thinking {\n      opacity: 1;\n    }\n    .state-dragging .expr-shocked {\n      opacity: 1;\n    }\n    .state-killing .expr-dead {\n      opacity: 1;\n    }\n\n\n.bot{width:120px;height:140px;animation:none!important;transform:none!important;touch-action:none;filter:none}.robot-svg{display:block;width:120px;height:140px;--anim-speed:1;--tilt-deg:0deg}.robot-svg #bot-eyes-group{translate:var(--gaze-x,0px) var(--gaze-y,0px)}\n@media(prefers-reduced-motion:reduce){.robot-svg *{animation:none!important;transition:none!important}}\n.state-killing *{animation-iteration-count:1!important;animation-fill-mode:forwards!important}", "svg": "<svg\n              id=\"astrobot-svg\" class=\"robot-svg state-idle\"\n              viewBox=\"0 0 240 280\"\n              xmlns=\"http://www.w3.org/2000/svg\"\n              role=\"img\"\n              aria-label=\"Animated Robot Bot Assistant\"\n            >\n              <defs>\n                \n                <linearGradient id=\"chassisGrad\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">\n                  <stop offset=\"0%\" stop-color=\"#f8fafc\" />\n                  <stop offset=\"55%\" stop-color=\"#cbd5e1\" />\n                  <stop offset=\"100%\" stop-color=\"#94a3b8\" />\n                </linearGradient>\n\n                <linearGradient id=\"chassisAccent\" x1=\"0%\" y1=\"0%\" x2=\"0%\" y2=\"100%\">\n                  <stop offset=\"0%\" stop-color=\"#38bdf8\" />\n                  <stop offset=\"100%\" stop-color=\"#6366f1\" />\n                </linearGradient>\n\n                <linearGradient id=\"visorGrad\" x1=\"0%\" y1=\"0%\" x2=\"0%\" y2=\"100%\">\n                  <stop offset=\"0%\" stop-color=\"#0f172a\" />\n                  <stop offset=\"100%\" stop-color=\"#020617\" />\n                </linearGradient>\n\n                <radialGradient id=\"eyeGlow\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n                  <stop offset=\"0%\" stop-color=\"#7dd3fc\" />\n                  <stop offset=\"60%\" stop-color=\"#38bdf8\" />\n                  <stop offset=\"100%\" stop-color=\"#0284c7\" />\n                </radialGradient>\n\n                <radialGradient id=\"shadowGrad\" cx=\"50%\" cy=\"50%\" r=\"50%\">\n                  <stop offset=\"0%\" stop-color=\"#020617\" stop-opacity=\"0.75\" />\n                  <stop offset=\"65%\" stop-color=\"#0ea5e9\" stop-opacity=\"0.22\" />\n                  <stop offset=\"100%\" stop-color=\"#020617\" stop-opacity=\"0\" />\n                </radialGradient>\n\n                <filter id=\"neonGlow\" x=\"-30%\" y=\"-30%\" width=\"160%\" height=\"160%\">\n                  <feGaussianBlur stdDeviation=\"3.5\" result=\"blur\" />\n                  <feComposite in=\"SourceGraphic\" in2=\"blur\" operator=\"over\" />\n                </filter>\n              </defs>\n\n              \n              <g id=\"drag-pin-halo\">\n                <ellipse cx=\"120\" cy=\"245\" rx=\"38\" ry=\"13\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"2.5\" stroke-dasharray=\"6 4\" />\n                <ellipse cx=\"120\" cy=\"245\" rx=\"16\" ry=\"6\" fill=\"rgba(56, 189, 248, 0.28)\" stroke=\"#7dd3fc\" stroke-width=\"1.5\" />\n                \n                <line x1=\"100\" y1=\"245\" x2=\"140\" y2=\"245\" stroke=\"#38bdf8\" stroke-width=\"1.2\" opacity=\"0.8\" />\n                <line x1=\"120\" y1=\"235\" x2=\"120\" y2=\"255\" stroke=\"#38bdf8\" stroke-width=\"1.2\" opacity=\"0.8\" />\n              </g>\n\n              \n              <circle id=\"landing-ripple\" cx=\"120\" cy=\"245\" r=\"0\" fill=\"none\" stroke=\"#38bdf8\" opacity=\"0\" />\n\n              \n              <ellipse id=\"bot-shadow\" cx=\"120\" cy=\"245\" rx=\"44\" ry=\"11\" fill=\"url(#shadowGrad)\" />\n\n              \n              <g id=\"bot-root\">\n                \n                <g id=\"kill-burst-group\">\n                  \n                  <circle cx=\"120\" cy=\"150\" r=\"52\" fill=\"rgba(239, 68, 68, 0.28)\" stroke=\"#ef4444\" stroke-width=\"4\" />\n                  <circle cx=\"120\" cy=\"150\" r=\"34\" fill=\"rgba(251, 146, 60, 0.45)\" stroke=\"#f97316\" stroke-width=\"3\" stroke-dasharray=\"10 6\" />\n                  \n                  <polygon points=\"120,78 132,126 180,112 144,146 186,176 135,168 142,216 120,176 98,216 105,168 54,176 96,146 60,112 108,126\" fill=\"#fef08a\" stroke=\"#ef4444\" stroke-width=\"2.5\" />\n                  \n                  <polygon points=\"48,92 62,86 56,102\" fill=\"#ef4444\" />\n                  <polygon points=\"192,88 178,82 184,98\" fill=\"#f97316\" />\n                  <polygon points=\"42,188 58,182 50,198\" fill=\"#f97316\" />\n                  <polygon points=\"198,190 182,184 190,200\" fill=\"#ef4444\" />\n                  <rect x=\"116\" y=\"48\" width=\"8\" height=\"18\" rx=\"3\" fill=\"#ef4444\" />\n                  <rect x=\"44\" y=\"144\" width=\"18\" height=\"7\" rx=\"3\" fill=\"#fbbf24\" />\n                  <rect x=\"178\" y=\"144\" width=\"18\" height=\"7\" rx=\"3\" fill=\"#fbbf24\" />\n                  <circle cx=\"75\" cy=\"75\" r=\"5.5\" fill=\"#ef4444\" />\n                  <circle cx=\"168\" cy=\"72\" r=\"5.5\" fill=\"#fbbf24\" />\n                  <circle cx=\"68\" cy=\"210\" r=\"5\" fill=\"#fbbf24\" />\n                  <circle cx=\"172\" cy=\"212\" r=\"6\" fill=\"#ef4444\" />\n                </g>\n\n                <g id=\"bot-hover-wrap\">\n\n                  \n                  <g id=\"celebrate-group\">\n                    \n                    <polygon points=\"45,65 49,73 58,74 51,80 53,89 45,84 37,89 39,80 32,74 41,73\" fill=\"#fbbf24\" />\n                    <polygon points=\"195,60 198,67 206,68 200,73 202,81 195,77 188,81 190,73 184,68 192,67\" fill=\"#34d399\" />\n                    <polygon points=\"68,32 70,37 76,38 71,42 73,47 68,44 63,47 65,42 60,38 66,37\" fill=\"#f472b6\" />\n                    <polygon points=\"174,30 176,35 182,36 177,40 179,45 174,42 169,45 171,40 166,36 172,35\" fill=\"#38bdf8\" />\n                    \n                    <rect x=\"35\" y=\"102\" width=\"10\" height=\"4\" rx=\"2\" fill=\"#f43f5e\" transform=\"rotate(-25 35 102)\" />\n                    <rect x=\"196\" y=\"100\" width=\"10\" height=\"4\" rx=\"2\" fill=\"#a855f7\" transform=\"rotate(30 196 100)\" />\n                    <circle cx=\"88\" cy=\"22\" r=\"4\" fill=\"#fbbf24\" />\n                    <circle cx=\"152\" cy=\"20\" r=\"4\" fill=\"#38bdf8\" />\n                  </g>\n\n                  \n                  <g id=\"bot-leg-left\">\n                    <path d=\"M98,198 L98,218 C98,223 110,223 110,218 L110,198 Z\" fill=\"#64748b\" />\n                    <rect x=\"93\" y=\"214\" width=\"22\" height=\"12\" rx=\"6\" fill=\"url(#chassisGrad)\" stroke=\"#475569\" stroke-width=\"1.5\" />\n                    \n                    <ellipse cx=\"104\" cy=\"227\" rx=\"7\" ry=\"2.5\" fill=\"#38bdf8\" opacity=\"0.8\" />\n                  </g>\n\n                  <g id=\"bot-leg-right\">\n                    <path d=\"M130,198 L130,218 C130,223 142,223 142,218 L142,198 Z\" fill=\"#64748b\" />\n                    <rect x=\"125\" y=\"214\" width=\"22\" height=\"12\" rx=\"6\" fill=\"url(#chassisGrad)\" stroke=\"#475569\" stroke-width=\"1.5\" />\n                    \n                    <ellipse cx=\"136\" cy=\"227\" rx=\"7\" ry=\"2.5\" fill=\"#38bdf8\" opacity=\"0.8\" />\n                  </g>\n\n                  \n                  <g id=\"bot-torso-group\">\n                    \n                    <rect x=\"110\" y=\"118\" width=\"20\" height=\"14\" rx=\"4\" fill=\"#475569\" />\n                    <line x1=\"113\" y1=\"123\" x2=\"127\" y2=\"123\" stroke=\"#94a3b8\" stroke-width=\"2\" stroke-linecap=\"round\" />\n\n                    \n                    <rect x=\"78\" y=\"128\" width=\"84\" height=\"76\" rx=\"26\" fill=\"url(#chassisGrad)\" stroke=\"#64748b\" stroke-width=\"2\" />\n                    \n                    <rect x=\"88\" y=\"138\" width=\"64\" height=\"52\" rx=\"16\" fill=\"#1e293b\" stroke=\"#334155\" stroke-width=\"1.5\" />\n\n                    \n                    <circle id=\"chest-core-ring\" cx=\"120\" cy=\"160\" r=\"14\" fill=\"#0f172a\" stroke=\"#38bdf8\" stroke-width=\"2\" />\n                    <circle id=\"chest-core-inner\" cx=\"120\" cy=\"160\" r=\"7\" fill=\"url(#chassisAccent)\" filter=\"url(#neonGlow)\" />\n                    \n                    <rect x=\"102\" y=\"180\" width=\"10\" height=\"3\" rx=\"1.5\" fill=\"#38bdf8\" opacity=\"0.85\" />\n                    <rect x=\"115\" y=\"180\" width=\"10\" height=\"3\" rx=\"1.5\" fill=\"#38bdf8\" opacity=\"0.55\" />\n                    <rect x=\"128\" y=\"180\" width=\"10\" height=\"3\" rx=\"1.5\" fill=\"#38bdf8\" opacity=\"0.35\" />\n                  </g>\n\n                  \n                  <g id=\"bot-arm-left\">\n                    \n                    <circle cx=\"78\" cy=\"146\" r=\"8\" fill=\"#475569\" />\n                    \n                    <rect x=\"54\" y=\"140\" width=\"22\" height=\"44\" rx=\"11\" fill=\"url(#chassisGrad)\" stroke=\"#64748b\" stroke-width=\"2\" />\n                    \n                    <circle cx=\"65\" cy=\"184\" r=\"7\" fill=\"#38bdf8\" />\n                    <circle cx=\"65\" cy=\"184\" r=\"4\" fill=\"#0f172a\" />\n                  </g>\n\n                  \n                  <g id=\"bot-arm-right\">\n                    \n                    <circle cx=\"162\" cy=\"146\" r=\"8\" fill=\"#475569\" />\n                    \n                    <rect x=\"164\" y=\"140\" width=\"22\" height=\"44\" rx=\"11\" fill=\"url(#chassisGrad)\" stroke=\"#64748b\" stroke-width=\"2\" />\n                    \n                    <circle cx=\"175\" cy=\"184\" r=\"7\" fill=\"#38bdf8\" />\n                    <circle cx=\"175\" cy=\"184\" r=\"4\" fill=\"#0f172a\" />\n                  </g>\n\n                  \n                  <g id=\"bot-head-group\">\n                    \n                    <circle class=\"beacon-wave-1\" cx=\"120\" cy=\"26\" r=\"0\" fill=\"none\" stroke=\"#fbbf24\" opacity=\"0\" />\n                    <circle class=\"beacon-wave-2\" cx=\"120\" cy=\"26\" r=\"0\" fill=\"none\" stroke=\"#38bdf8\" opacity=\"0\" />\n\n                    \n                    <g id=\"antenna-stem\">\n                      <path d=\"M120,54 L120,30\" stroke=\"#94a3b8\" stroke-width=\"4.5\" stroke-linecap=\"round\" />\n                      <ellipse cx=\"120\" cy=\"54\" rx=\"12\" ry=\"4\" fill=\"#64748b\" />\n                      <circle id=\"antenna-orb\" cx=\"120\" cy=\"26\" r=\"7.5\" fill=\"#38bdf8\" />\n                      <circle cx=\"118\" cy=\"24\" r=\"2.2\" fill=\"#ffffff\" opacity=\"0.9\" />\n                    </g>\n\n                    \n                    <rect x=\"52\" y=\"76\" width=\"10\" height=\"24\" rx=\"5\" fill=\"url(#chassisAccent)\" stroke=\"#475569\" stroke-width=\"1.5\" />\n                    <rect x=\"178\" y=\"76\" width=\"10\" height=\"24\" rx=\"5\" fill=\"url(#chassisAccent)\" stroke=\"#475569\" stroke-width=\"1.5\" />\n\n                    \n                    <rect x=\"60\" y=\"52\" width=\"120\" height=\"70\" rx=\"28\" fill=\"url(#chassisGrad)\" stroke=\"#64748b\" stroke-width=\"2\" />\n                    \n                    <path d=\"M84,60 Q120,55 156,60\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\"0.7\" />\n\n                    \n                    <rect x=\"72\" y=\"64\" width=\"96\" height=\"48\" rx=\"18\" fill=\"url(#visorGrad)\" stroke=\"#334155\" stroke-width=\"2\" />\n                    \n                    <path d=\"M82,70 Q115,67 148,70\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"1\" stroke-linecap=\"round\" opacity=\"0.25\" />\n\n                    \n                    <g id=\"thinking-ring\">\n                      <circle cx=\"120\" cy=\"88\" r=\"17\" fill=\"none\" stroke=\"#fbbf24\" stroke-width=\"2.5\" stroke-dasharray=\"16 10\" />\n                      <circle cx=\"120\" cy=\"88\" r=\"10\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"2\" stroke-dasharray=\"8 8\" />\n                    </g>\n\n                    \n                    <g id=\"bot-eyes-group\">\n\n                      \n                      <g class=\"expr-normal\">\n                        <rect class=\"eye-pupil\" x=\"88\" y=\"78\" width=\"18\" height=\"20\" rx=\"9\" fill=\"url(#eyeGlow)\" filter=\"url(#neonGlow)\" />\n                        <rect class=\"eye-pupil\" x=\"134\" y=\"78\" width=\"18\" height=\"20\" rx=\"9\" fill=\"url(#eyeGlow)\" filter=\"url(#neonGlow)\" />\n                        \n                        <circle class=\"eye-pupil\" cx=\"93\" cy=\"83\" r=\"2.5\" fill=\"#ffffff\" />\n                        <circle class=\"eye-pupil\" cx=\"139\" cy=\"83\" r=\"2.5\" fill=\"#ffffff\" />\n                        \n                        <path d=\"M113,102 Q120,106 127,102\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"2.2\" stroke-linecap=\"round\" />\n                      </g>\n\n                      \n                      <g class=\"expr-happy\">\n                        <path d=\"M87,90 Q97,76 107,90\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"4.5\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        <path d=\"M133,90 Q143,76 153,90\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"4.5\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        \n                        <path d=\"M110,98 Q120,108 130,98 Z\" fill=\"#38bdf8\" />\n                        \n                        <ellipse cx=\"83\" cy=\"96\" rx=\"4.5\" ry=\"2.5\" fill=\"#f472b6\" opacity=\"0.75\" />\n                        <ellipse cx=\"157\" cy=\"96\" rx=\"4.5\" ry=\"2.5\" fill=\"#f472b6\" opacity=\"0.75\" />\n                      </g>\n\n                      \n                      <g class=\"expr-thinking\">\n                        \n                        <rect x=\"86\" y=\"83\" width=\"20\" height=\"10\" rx=\"4\" fill=\"#fbbf24\" />\n                        <rect x=\"134\" y=\"83\" width=\"20\" height=\"10\" rx=\"4\" fill=\"#fbbf24\" />\n                        \n                        <line x1=\"86\" y1=\"76\" x2=\"105\" y2=\"79\" stroke=\"#38bdf8\" stroke-width=\"2.5\" stroke-linecap=\"round\" />\n                        <line x1=\"134\" y1=\"78\" x2=\"154\" y2=\"74\" stroke=\"#38bdf8\" stroke-width=\"2.5\" stroke-linecap=\"round\" />\n                        \n                        <path d=\"M111,103 L116,100 L121,104 L126,100 L130,103\" fill=\"none\" stroke=\"#fbbf24\" stroke-width=\"2\" stroke-linecap=\"round\" />\n                      </g>\n\n                      \n                      <g class=\"expr-shocked\">\n                        \n                        <circle cx=\"96\" cy=\"86\" r=\"10\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"3.5\" />\n                        <circle cx=\"96\" cy=\"86\" r=\"3.5\" fill=\"#ffffff\" />\n                        <circle cx=\"144\" cy=\"86\" r=\"10\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"3.5\" />\n                        <circle cx=\"144\" cy=\"86\" r=\"3.5\" fill=\"#ffffff\" />\n                        \n                        <ellipse cx=\"120\" cy=\"101\" rx=\"5.5\" ry=\"6.5\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"3\" />\n                        \n                        <path d=\"M161,72 C161,72 166,79 166,82 C166,85 163.5,87 161,87 C158.5,87 156,85 156,82 C156,79 161,72 161,72 Z\" fill=\"#38bdf8\" />\n                      </g>\n\n                      \n                      <g class=\"expr-dead\">\n                        \n                        <line x1=\"88\" y1=\"78\" x2=\"104\" y2=\"94\" stroke=\"#ef4444\" stroke-width=\"4\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        <line x1=\"104\" y1=\"78\" x2=\"88\" y2=\"94\" stroke=\"#ef4444\" stroke-width=\"4\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        \n                        <line x1=\"136\" y1=\"78\" x2=\"152\" y2=\"94\" stroke=\"#ef4444\" stroke-width=\"4\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        <line x1=\"152\" y1=\"78\" x2=\"136\" y2=\"94\" stroke=\"#ef4444\" stroke-width=\"4\" stroke-linecap=\"round\" filter=\"url(#neonGlow)\" />\n                        \n                        <path d=\"M104,103 L112,98 L118,105 L124,97 L130,104 L136,100\" fill=\"none\" stroke=\"#ef4444\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />\n                      </g>\n\n                    </g>\n                  </g>\n\n                </g>\n              </g>\n            </svg>"};
})(typeof globalThis !== "undefined" ? globalThis : this);
(function(root){
  function describeProgress(state) {
    if(state.status === 'completed')return 'Finished';
    if(state.status === 'cancelled')return 'Stopped';
    if(state.status === 'incomplete')return 'Needs attention - open results';
    if(state.status === 'error')return state.source ? 'Needs attention' : 'Manual screen required';
    if(state.status === 'paused')return 'Paused';
    if(state.activeQuery?.type === 'links')return `Reviewing links for the top ${(state.tdIds || []).length} matches...`;
    const type=state.activeQuery?.type || '';
    const name=type==='banner-city'?'business name + city':type==='banner-state'?'business name + state':type.startsWith('address')?'address':type.startsWith('banner')?'business name':type==='phone'?'phone':type==='store-banner'?'store number':'records';
    if(['running','waiting'].includes(state.status))return state.activeQuery ? `Searching ${name} · ${state.progress || 0} of ${state.total || 0}` : 'Starting searches...';
    return 'Ready';
  }
  root.PickerBookmarkProgress={describeProgress};
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function (root) {
  const STORAGE_KEY = 'picker-bookmark-v1-recovery';
  const INPUT_JOBS_ROUTE = '#/InputMMJobs';
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const key = value => clean(value).toLowerCase().replace(/[^a-z0-9]/g, '');
  const visible = element => {
    if (!element || !element.getClientRects?.().length) return false;
    const view = element.ownerDocument?.defaultView;
    for (let node = element; node?.nodeType === 1; node = node.parentElement) {
      if (node.hidden || node.getAttribute('aria-hidden') === 'true') return false;
      const style = view?.getComputedStyle?.(node);
      if (style && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)) return false;
    }
    return true;
  };
  const setValue = (input, value) => {
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  function clickLikeUser(element, win) {
    if (!element?.isConnected || element.disabled) return false;
    const rect = element.getBoundingClientRect();
    const point = { bubbles: true, cancelable: true, view: win, button: 0, buttons: 1,
      clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
    element.focus?.();
    try { if (win.PointerEvent) element.dispatchEvent(new win.PointerEvent('pointerdown', { ...point, pointerId: 1, pointerType: 'mouse', isPrimary: true })); } catch {}
    element.dispatchEvent(new win.MouseEvent('mousedown', point));
    try { if (win.PointerEvent) element.dispatchEvent(new win.PointerEvent('pointerup', { ...point, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true })); } catch {}
    element.dispatchEvent(new win.MouseEvent('mouseup', { ...point, buttons: 0 }));
    element.dispatchEvent(new win.MouseEvent('click', { ...point, buttons: 0 }));
    return true;
  }
  function invokeReactClick(button, win) {
    if (!button?.isConnected) return false;
    const icon = button.querySelector('svg[data-testid^="action-button-"]');
    const candidates = [button, button.querySelector('.MuiIconButton-label'), icon].filter(Boolean);
    for (const element of candidates) {
      const propertyKey = Object.keys(element).find(name => name.startsWith('__reactProps$') || name.startsWith('__reactEventHandlers$'));
      const handler = propertyKey && element[propertyKey]?.onClick;
      if (typeof handler !== 'function') continue;
      const nativeEvent = new win.MouseEvent('click', { bubbles: true, cancelable: true, view: win, button: 0 });
      const event = {
        type: 'click', target: icon || button, currentTarget: button, nativeEvent, button: 0, buttons: 0,
        preventDefault() { nativeEvent.preventDefault(); },
        stopPropagation() { nativeEvent.stopPropagation(); },
        persist() {},
      };
      try { handler(event); return true; } catch {}
    }
    return false;
  }
  function capture(doc, win) {
    const manual = [...doc.querySelectorAll('[data-testid="manual-match"]')].find(visible);
    const inManual = manual && [...manual.querySelectorAll('#matchFilter, input[placeholder*="filter selected" i]')].find(visible);
    const labeledFilter = [...doc.querySelectorAll('label')].find(label => visible(label) && key(label.textContent) === 'matchfilter');
    const labeledInput = labeledFilter?.parentElement?.querySelector('input') || labeledFilter?.closest('.MuiFormControl-root')?.querySelector('input');
    const filter = inManual || labeledInput || [...doc.querySelectorAll('#matchFilter, input[placeholder*="filter selected" i]')].find(visible);
    const batchScopes = [...doc.querySelectorAll('.modal-content-cls')].filter(visible);
    const batchText = batchScopes.map(scope => clean(scope.innerText || scope.textContent)).find(text => /Batch\s*Id\s*:\s*[\w-]+/i.test(text)) || clean(doc.body?.innerText || doc.body?.textContent);
    const batchId = clean(batchText.match(/Batch\s*Id\s*:\s*([\w-]+)/i)?.[1] || doc.querySelector('#batchId')?.value);
    const filterName = clean(filter?.value);
    const sourceUrl = win.location.href;
    const target = inputJobsUrl(sourceUrl);
    return { batchId, filterName, noFilter: !!filter && !filterName, filterCaptured: !!filter, capturedAt: Date.now(), sourceUrl, targetUrl: target?.href || '' };
  }
  function inputJobsUrl(sourceUrl) {
    try {
      const target = new URL(sourceUrl);
      if (target.protocol !== 'https:' || !target.hostname.toLowerCase().startsWith('gsrs-')) return null;
      target.hash = INPUT_JOBS_ROUTE;
      return target;
    } catch { return null; }
  }
  function create({ document: doc, window: win }) {
    const current = capture(doc, win);
    let previous = {};
    try { previous = JSON.parse(win.sessionStorage.getItem(STORAGE_KEY) || '{}'); } catch {}
    const batchId = current.batchId || previous.batchId || '';
    const sameBatch = !current.batchId || !previous.batchId || current.batchId === previous.batchId;
    const context = {
      ...current,
      batchId,
      filterName: current.filterCaptured ? current.filterName : (sameBatch ? previous.filterName || '' : ''),
      noFilter: current.filterCaptured ? current.noFilter : (sameBatch ? previous.noFilter ?? true : false),
      filterCaptured: current.filterCaptured || (sameBatch && !!previous.filterCaptured),
      sourceUrl: current.sourceUrl || previous.sourceUrl || '',
      targetUrl: inputJobsUrl(current.sourceUrl || previous.sourceUrl || '')?.href || '',
    };
    try { win.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(context)); } catch {}
    const contextListeners = new Set();
    let captureInterval = 0;
    const contextSnapshot = () => ({ batchId: context.batchId, filterName: context.filterName, noFilter: context.noFilter, filterCaptured: context.filterCaptured, sourceUrl: context.sourceUrl, targetUrl: context.targetUrl, capturedAt: context.capturedAt });
    const publishContext = () => {
      try { win.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(context)); } catch {}
      const snapshot = contextSnapshot();
      contextListeners.forEach(listener => { try { listener(snapshot); } catch {} });
    };
    function refreshContext() {
      const fresh = capture(doc, win);
      const batchChanged = !!fresh.batchId && !!context.batchId && fresh.batchId !== context.batchId;
      let changed = false;
      if (fresh.batchId && fresh.batchId !== context.batchId) { context.batchId = fresh.batchId; changed = true; }
      if (fresh.filterCaptured) {
        if (context.filterCaptured !== true || context.filterName !== fresh.filterName || context.noFilter !== fresh.noFilter) changed = true;
        context.filterCaptured = true; context.filterName = fresh.filterName; context.noFilter = fresh.noFilter;
      } else if (batchChanged && context.filterCaptured) {
        context.filterCaptured = false; context.filterName = ''; context.noFilter = false; changed = true;
      }
      if (fresh.sourceUrl && fresh.sourceUrl !== context.sourceUrl) { context.sourceUrl = fresh.sourceUrl; changed = true; }
      const targetUrl = inputJobsUrl(context.sourceUrl)?.href || '';
      if (targetUrl !== context.targetUrl) { context.targetUrl = targetUrl; changed = true; }
      if (changed) publishContext();
      if (context.batchId && context.filterCaptured) { clearInterval(captureInterval); captureInterval = 0; }
      return contextSnapshot();
    }
    const subscribe = listener => { contextListeners.add(listener); try { listener(contextSnapshot()); } catch {} return () => contextListeners.delete(listener); };
    captureInterval = win.setInterval(refreshContext, 500);
    let timer = 0, stopped = false, stage = 'start', startedAt = 0, stableAt = 0, lastSignature = '', actionButton = null, actionAttempts = 0, reactClickTried = false, menuItemsBefore = new WeakSet(), overlaysBefore = new WeakSet(), filterBeforeSignature = '', filterSearchClicked = false;
    const elapsed = () => Date.now() - startedAt;
    const announce = (message, error = false) => { try { onStatus?.(message, error); } catch {} };
    let onStatus = null;
    function fail(message) { stopped = true; clearInterval(timer); announce(message, true); return false; }
    function done(message) { stopped = true; clearInterval(timer); announce(message, false); return true; }
    function routeToJobs() {
      const target = inputJobsUrl(win.location.href);
      if (!target) return fail('Recovery needs an HTTPS GSRS address whose host starts with “gsrs-”. Open Picker from the GSRS Manual Match screen.');
      context.sourceUrl = win.location.href;
      context.targetUrl = target.href;
      publishContext();
      if (win.location.hash !== INPUT_JOBS_ROUTE) { stage = 'jobs'; win.location.hash = INPUT_JOBS_ROUTE; startedAt = Date.now(); announce('Opening Input MM Jobs…'); return; }
      stage = 'batch-search'; startedAt = Date.now();
    }
    function findTableByHeaders(required, scope = doc) {
      return [...scope.querySelectorAll('table')].map(table => {
        const headers = [...table.querySelectorAll('thead th')].map(cell => key(cell.getAttribute('title') || cell.textContent));
        return { table, headers };
      }).find(item => required.every(header => item.headers.some(value => value === key(header) || value.includes(key(header)))));
    }
    function findFilterDialog() {
      const title = [...doc.querySelectorAll('[data-testid="modal-title"]')].find(el => visible(el) && /match\s*filter/i.test(clean(el.innerText)));
      return title?.closest('.modal-content-cls') || title?.closest('[role="dialog"]') || null;
    }
    function filterTableSignature(table) {
      return table ? [...table.querySelectorAll('tbody tr')].map(row => clean(row.innerText)).join('|') : 'missing';
    }
    function snapshotActionPopup() {
      menuItemsBefore = new WeakSet([...doc.querySelectorAll('body *')].filter(el => visible(el) && key(el.innerText) === 'manualmatch'));
      overlaysBefore = new WeakSet([...doc.querySelectorAll('.MuiPopover-root, .MuiMenu-paper, .MuiPaper-root, [role="menu"]')].filter(visible));
    }
    function findNewManualMatchItem() {
      const exact = [...doc.querySelectorAll('body *')].filter(el => visible(el) && key(el.innerText) === 'manualmatch' && !menuItemsBefore.has(el));
      for (const element of exact) {
        const clickable = element.closest('.MuiMenuItem-root, [role="menuitem"], li, button, [role="button"], [tabindex="0"]') || element;
        if (visible(clickable) && key(clickable.innerText) === 'manualmatch') return clickable;
      }
      return null;
    }
    function findManualMatchInPopup() {
      const roots = [...doc.querySelectorAll('.MuiPopover-root, .MuiMenu-paper, .MuiPaper-root, .MuiPopper-root, [role="menu"], [role="listbox"]')].filter(visible);
      for (const root of roots) {
        const exact = [...root.querySelectorAll('*')].filter(el => visible(el) && key(el.innerText) === 'manualmatch');
        for (const element of exact) {
          const clickable = element.closest('.MuiMenuItem-root, [role="menuitem"], li, button, [role="button"], [tabindex="0"]') || element;
          if (root.contains(clickable) && visible(clickable) && key(clickable.innerText) === 'manualmatch') return clickable;
        }
      }
      return null;
    }
    function actionPopupOpen() {
      return [...doc.querySelectorAll('.MuiPopover-root, .MuiMenu-paper, .MuiPaper-root, [role="menu"]')]
        .some(el => visible(el) && !overlaysBefore.has(el));
    }
    function tick() {
      if (stopped) return;
      try {
        if (stage === 'start') {
          refreshContext();
          if (!context.batchId) return fail('Recovery could not find a Batch ID from when Picker launched. Reopen Picker on the Manual Match screen and try again.');
          if (!context.filterCaptured) {
            if (elapsed() < 15000) { announce(`Waiting for the Manual Match settings to load… Batch ID: ${context.batchId}; Match Filter: not captured yet.`); return; }
            return fail(`Recovery could not read the Match Filter setting. Batch ID: ${context.batchId}; Match Filter: not captured. Reopen Picker after the Manual Match screen has finished loading.`);
          }
          routeToJobs(); return;
        }
        if (elapsed() > 120000) return fail('GSRS took too long to respond. Wait for the page to finish, then start recovery again.');
        if (stage === 'jobs') {
          if (win.location.hash !== '#/InputMMJobs') return;
          stage = 'batch-search'; startedAt = Date.now();
        }
        if (stage === 'batch-search') {
          const input = doc.querySelector('input#batchId, input[data-testid="batchid"]');
          if (!input || !visible(input)) return;
          const search = doc.querySelector('[data-testid="search-button"]');
          if (!search) return;
          if (input.value !== context.batchId) setValue(input, context.batchId);
          search.click();
          stage = 'batch-results'; startedAt = Date.now(); stableAt = 0; lastSignature = '';
          announce(`Searching for Batch ID ${context.batchId}…`); return;
        }
        if (stage === 'batch-results') {
          const tableRoot = doc.querySelector('[data-testid="inputjobs-densetable"]') || doc;
          const found = findTableByHeaders(['Batch ID'], tableRoot);
          if (!found) return;
          if (found.table.querySelector('[aria-busy="true"], [role="progressbar"], .MuiCircularProgress-root') || elapsed() < 1800) return;
          const batchIndex = found.headers.findIndex(value => value.includes('batchid'));
          const rows = [...found.table.querySelectorAll('tbody tr')].filter(row => clean(row.children[batchIndex]?.innerText) === context.batchId);
          const signature = `${rows.length}:${rows.map(row => clean(row.innerText)).join('|')}`;
          if (signature !== lastSignature) { lastSignature = signature; stableAt = Date.now(); return; }
          if (!stableAt || Date.now() - stableAt < 1200) return;
          if (rows.length !== 1) return fail(`Recovery found ${rows.length} rows for Batch ID ${context.batchId}. It needs exactly one matching batch.`);
          const row = rows[0];
          const actionIcon = row.querySelector('svg[data-testid^="action-button-"]');
          actionButton = actionIcon?.closest('button[type="button"]') || actionIcon?.parentElement?.closest('button') || row.querySelector('button[aria-label*="Action"], button[title*="Action"]');
          if (!actionButton) return fail('The matching batch row has no Action menu.');
          actionAttempts = 1;
          reactClickTried = false;
          snapshotActionPopup();
          actionButton.scrollIntoView?.({ block: 'center', inline: 'center' });
          clickLikeUser(actionButton, win); stage = 'batch-menu'; startedAt = Date.now(); announce('Found the batch row button. Clicking its three dots…'); return;
        }
        if (stage === 'batch-menu') {
          const menuItem = findManualMatchInPopup() || findNewManualMatchItem();
          if (!menuItem) {
            const popupOpen = actionPopupOpen();
            if (!popupOpen && Date.now() - startedAt > 1800 && actionAttempts < 3 && actionButton?.isConnected) {
              actionAttempts++;
              if (!reactClickTried) {
                reactClickTried = true;
                if (invokeReactClick(actionButton, win)) { startedAt = Date.now(); announce('Asking the GSRS row button to open its Action menu…'); return; }
              }
              snapshotActionPopup();
              clickLikeUser(actionButton, win); startedAt = Date.now(); announce(`The three-dot button did not open its menu; retrying (${actionAttempts}/3)…`);
            } else if (popupOpen && Date.now() - startedAt > 6000) return fail('The Action popup opened, but its Manual Match option could not be identified.');
            else if (!popupOpen && Date.now() - startedAt > 6000) return fail('The batch is found, but GSRS is not opening the row Action menu. The bookmark cannot continue until that menu opens.');
            return;
          }
          clickLikeUser(menuItem, win); stage = 'manual-screen'; startedAt = Date.now(); announce('Selecting Manual Match from the open Action popup…'); return;
        }
        if (stage === 'manual-screen') {
          const manual = [...doc.querySelectorAll('[data-testid="manual-match"]')].find(visible);
          if (!manual) return;
          const filter = [...manual.querySelectorAll('#matchFilter')].find(visible);
          if (!filter) return;
          if (context.noFilter) {
            if (clean(filter.value)) return fail('The Manual Match screen has a selected filter, but Picker launched with no filter selected.');
            return done(`Recovered Batch ID ${context.batchId}. Manual Match is open with no filter selected.`);
          }
          if (clean(filter.value) === context.filterName) return done(`Recovered Batch ID ${context.batchId} and restored filter ${context.filterName}.`);
          filter.click(); stage = 'filter-dialog'; startedAt = Date.now(); announce(`Finding Match Filter ${context.filterName}…`); return;
        }
        if (stage === 'filter-dialog') {
          const modal = findFilterDialog();
          if (!modal) return;
          const labels = [...modal.querySelectorAll('label')];
          const nameLabel = labels.find(label => clean(label.textContent).toLowerCase() === 'filter name');
          const nameInput = nameLabel?.parentElement?.querySelector('input') || nameLabel?.closest('.MuiFormControl-root')?.querySelector('input');
          const search = [...modal.querySelectorAll('button')].find(button => clean(button.getAttribute('title')).toLowerCase() === 'search');
          if (!nameInput || !search) return;
          const table = findTableByHeaders(['Filter ID', 'Filter Name'], modal)?.table;
          filterBeforeSignature = filterTableSignature(table);
          filterSearchClicked = false;
          setValue(nameInput, context.filterName);
          if (clean(nameInput.value) !== context.filterName) return fail('GSRS did not accept the saved filter name in the Filter Name search field.');
          ['keydown', 'keypress', 'keyup'].forEach(type => nameInput.dispatchEvent(new win.KeyboardEvent(type, { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })));
          stage = 'filter-results'; startedAt = Date.now(); stableAt = 0; lastSignature = filterBeforeSignature; announce(`Searching filters for “${context.filterName}”…`); return;
        }
        if (stage === 'filter-results') {
          const modal = findFilterDialog();
          if (!modal) return;
          const table = modal && findTableByHeaders(['Filter ID', 'Filter Name'], modal)?.table;
          if (!table) return;
          const currentSignature = filterTableSignature(table);
          if (!filterSearchClicked && currentSignature === filterBeforeSignature && elapsed() > 1000) {
            const search = [...modal.querySelectorAll('button')].find(button => clean(button.getAttribute('title')).toLowerCase() === 'search');
            if (search) {
              filterSearchClicked = true; search.click(); startedAt = Date.now(); stableAt = 0; lastSignature = currentSignature;
              announce('Submitting the filter name search…'); return;
            }
          }
          if (table.querySelector('[aria-busy="true"], [role="progressbar"], .MuiCircularProgress-root') || elapsed() < 1800) return;
          const headers = [...table.querySelectorAll('thead th')].map(cell => key(cell.getAttribute('title') || cell.textContent));
          const nameIndex = headers.findIndex(value => value.includes('filtername'));
          const rows = [...table.querySelectorAll('tbody tr')].filter(row => clean(row.children[nameIndex]?.innerText) === context.filterName);
          const signature = `${rows.length}:${currentSignature}`;
          if (signature !== lastSignature) { lastSignature = signature; stableAt = Date.now(); return; }
          if (!stableAt || Date.now() - stableAt < 1200) return;
          if (rows.length !== 1) return fail(`Filter search returned ${rows.length} exact matches for “${context.filterName}”. It needs exactly one.`);
          const selection = rows[0].querySelector('input[type="radio"],input[type="checkbox"]');
          announce(`Found the filter “${context.filterName}”. Selecting it…`);
          if (selection) clickLikeUser(selection, win); else clickLikeUser(rows[0], win);
          stage = 'filter-accept'; startedAt = Date.now(); return;
        }
        if (stage === 'filter-accept') {
          const modal = findFilterDialog();
          if (!modal) { stage = 'filter-applied'; startedAt = Date.now(); return; }
          const ok = modal.querySelector('[data-testid="ok-button"]');
          if (ok && !ok.disabled) {
            clickLikeUser(ok, win); stage = 'filter-applied'; startedAt = Date.now(); announce('Confirming the selected filter…'); return;
          }
          if (elapsed() > 15000) return fail('The filter row was found, but GSRS did not enable OK after selection.');
          return;
        }
        if (stage === 'filter-applied') {
          const filter = [...(doc.querySelector('[data-testid="manual-match"]')?.querySelectorAll('#matchFilter') || [])].find(visible);
          if (filter && clean(filter.value) === context.filterName) return done(`Recovered Batch ID ${context.batchId} and restored filter ${context.filterName}.`);
        }
      } catch (error) { fail(`Recovery stopped safely: ${clean(error?.message) || 'GSRS changed during recovery'}`); }
    }
    function recover(statusCallback) {
      if (stopped) { stage = 'start'; stopped = false; }
      onStatus = statusCallback;
      startedAt = Date.now();
      refreshContext();
      timer = win.setInterval(tick, 400);
      tick();
      return { cancel() { stopped = true; win.clearInterval(timer); } };
    }
    function dispose() { if (captureInterval) win.clearInterval(captureInterval); captureInterval = 0; contextListeners.clear(); }
    return { context, recover, subscribe, refreshContext, dispose };
  }
  root.PickerBookmarkRecovery = { create, capture };
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function (root) {
  function mount({ document, window, store, controller, lifecycle, recovery, onKilled }) {
    const Engine = root.PickerDuplicateEngine;
    const Layout = root.PickerBotLayout;
    const host = document.createElement('div');
    host.id = 'picker-bookmark-v1-host';
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483647;font-family:Inter,Segoe UI,Arial,sans-serif';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        *{box-sizing:border-box}.shell{--accent:#2563eb;--accent-hover:#1d4ed8;--text:#111827;--muted:#64748b;--surface:#fff;--subtle:#f8fafc;--border:#e2e8f0;--success:#15803d;--warning:#b45309;--error:#b91c1c;position:relative;color:var(--text)}.bot{padding:0;border:0;background:transparent;cursor:grab}.bot:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
        .panel{display:none;position:fixed;width:min(430px,calc(100vw - 24px));max-height:calc(100vh - 24px);background:var(--surface);border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 32px rgba(15,23,42,.18);overflow:hidden}.panel.open{display:flex;flex-direction:column}.head{min-height:62px;padding:11px 12px;background:#092554;border-bottom:1px solid #193c70;display:flex;align-items:center;gap:10px}.logo{width:34px;height:34px;border-radius:7px;background:#0875ec;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:750}.title{font-size:15px;font-weight:700;color:#fff}.sub{font-size:11px;color:#d7e7ff;margin-top:1px}.panel-state{flex:none;margin-left:auto;padding:5px 8px;border-radius:999px;background:#dcfce7;color:#166534;font-size:11px;font-weight:750}.panel-state[data-status=running],.panel-state[data-status=waiting],.panel-state[data-status=paused]{background:#dbeafe;color:#1e40af}.panel-state[data-status=incomplete],.panel-state[data-status=error]{background:#fee2e2;color:#991b1b}.panel-state[data-status=completed]{background:#dcfce7;color:#166534}.close{margin-left:0;width:34px;padding:0;justify-content:center;background:#fff;color:#17417c}.scroll{padding:12px;overflow:auto}.source{padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--subtle)}.source strong{display:block;font-size:14px;font-weight:700}.meta,.notice{font-size:11px;color:var(--muted);line-height:1.5;margin-top:4px;overflow-wrap:anywhere}.notice{padding:9px 10px;background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe;border-radius:6px;margin:12px 0}.label{font-size:11px;font-weight:750;color:#334155;text-transform:uppercase;letter-spacing:.06em;margin:16px 0 7px}.fields,.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.field,.btn{min-height:38px;border:1px solid #cbd5e1;background:var(--surface);color:#24354b;border-radius:7px;padding:8px 9px;font-family:inherit;font-size:12px;font-weight:650;cursor:pointer;text-align:left;transition:background .15s,border-color .15s}.btn{display:inline-flex;align-items:center;gap:6px}.btn svg{width:15px;height:15px;flex:none}.field span{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;font-weight:700}.field b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;font-size:12px}.field:hover,.btn:hover:not(:disabled){border-color:#94a3b8;background:#f1f5f9}.field:focus-visible,.btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.btn:disabled,.field:disabled{opacity:.48;cursor:not-allowed}.primary{background:var(--accent);border-color:var(--accent);color:#fff}.primary:hover:not(:disabled){background:var(--accent-hover);border-color:var(--accent-hover)}.controls .run{grid-column:1/-1;justify-content:center;min-height:44px;font-size:14px;text-align:center}.progress{height:7px;background:#e2e8f0;border-radius:6px;overflow:hidden;margin-top:8px}.fill{height:100%;width:0;background:var(--accent);transition:width .25s}.result{border:1px solid var(--border);border-left:4px solid var(--warning);border-radius:8px;padding:10px;margin-top:8px}.result.direct{border-left-color:var(--error);background:#fffafa}.result.exact{border-left-color:var(--success)}.result h4{font-size:12px;margin:0 0 5px;font-weight:700}.result p{font-size:11px;color:#405168;margin:4px 0;line-height:1.45}.result-actions{display:flex;gap:8px;margin-top:8px}.empty{border:1px dashed #cbd5e1;border-radius:8px;padding:14px;text-align:center;color:var(--muted);font-size:11px}.actions{padding:10px 12px;border-top:1px solid var(--border);background:var(--subtle);display:flex;justify-content:flex-end}.danger{color:var(--error);border-color:#fecaca}.dragging{user-select:none}
        .result-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.result-heading h4{min-width:0;overflow-wrap:anywhere}.record-status{display:inline-block;flex:none;max-width:50%;overflow-wrap:anywhere;border:1px solid #cbd5e1;border-radius:999px;padding:3px 7px;font-size:11px;font-weight:650;line-height:1.4;background:#f1f5f9;color:#475569}.record-status[data-status=open]{background:#f0fdf4;border-color:#bbf7d0;color:#166534}.record-status[data-status=closed]{background:#fef2f2;border-color:#fecaca;color:#991b1b}.record-status[data-status=unverified]{background:#fffbeb;border-color:#fde68a;color:#92400e}.record-status[data-status=duplicate]{background:#eff6ff;border-color:#bfdbfe;color:#1e40af}
        .notice[data-tone=warning]{background:#fffbeb;border-color:#fde68a;color:#92400e;font-weight:600}
        .quick-searches{position:absolute;bottom:calc(100% + 4px);left:calc(50% + var(--toolbar-offset,0px));transform:translateX(-50%);display:flex;gap:3px;padding:3px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 2px 8px #0f172a18}.quick-search{width:30px;height:30px;padding:0;border:1px solid #cbd5e1;border-radius:5px;background:#fff;color:#1e40af;font:600 11px Segoe UI,sans-serif;cursor:pointer}.quick-search:hover{background:#eff6ff}.quick-search:disabled{opacity:.4;cursor:not-allowed}.quick-search:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
        .bot-status{position:absolute;right:calc(100% + 10px);bottom:42px;display:flex;align-items:center;gap:8px;width:max-content;max-width:min(290px,calc(100vw - 164px));flex-wrap:wrap;padding:7px 9px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#334155;box-shadow:0 2px 8px #0f172a18;font:500 11px Segoe UI,sans-serif}.bot-status[hidden]{display:none}.status-right .bot-status{right:auto;left:calc(100% + 10px)}.bot-progress{max-width:160px;overflow-wrap:anywhere}.quick-pause{border:1px solid #bfdbfe;background:#eff6ff;color:#1e40af;border-radius:5px;padding:4px 7px;font-size:10px;cursor:pointer}.quick-pause[hidden]{display:none}.quick-stop{border:1px solid #fecaca;background:#fef2f2;color:#991b1b;border-radius:5px;padding:4px 7px;font-size:10px;cursor:pointer}.quick-stop[hidden]{display:none}.conflicts{color:#92400e!important}.source-inference{font-size:10px;color:#64748b}
        .capture-note{font-size:10px;line-height:1.45;color:var(--muted);margin:2px 0 9px}.captures{display:grid;gap:7px;max-height:210px;overflow:auto;overscroll-behavior:contain}.capture{border:1px solid #bfdbfe;border-left:4px solid #2563eb;border-radius:7px;padding:9px;background:#f5f9ff}.capture[data-status=searching]{border-color:#93c5fd;border-left-color:#1d4ed8;background:#eff6ff}.capture[data-status=complete]{border-left-color:#2563eb}.capture[data-status=incomplete]{border-color:#fecaca;border-left-color:#b91c1c;background:#fffafa}.capture-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;font-size:11px}.capture-head strong{min-width:0;overflow-wrap:anywhere}.capture-state{flex:none;color:#475569;font-size:10px;font-weight:650}.capture[data-status=searching] .capture-state{color:#1d4ed8;font-weight:700}.capture-meta{font-size:10px;color:#475569;margin-top:4px}.capture-row{padding:6px 7px;margin-top:6px;border:1px solid #dbeafe;border-radius:5px;background:#fff;font-size:10px;line-height:1.45}.capture-row strong{display:block;color:#1e3a8a;font-size:10px}.capture-row span{display:block;color:#475569;overflow-wrap:anywhere;margin-top:2px}.capture-diagnostic{font-size:10px;color:var(--error);margin-top:5px;overflow-wrap:anywhere}.data-section{margin-top:16px;padding:11px;border:1px solid var(--border);border-radius:9px;background:#fff}.captured-section{border-color:#bfdbfe;background:#f8fbff}.duplicate-section{border-color:#fde68a;background:#fffdf5}.data-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:5px}.data-heading h2{margin:0;color:var(--text);font-size:13px;line-height:1.35}.data-heading p{margin:3px 0 0;color:var(--muted);font-size:10px;line-height:1.4}.data-count{flex:none;padding:4px 7px;border-radius:999px;background:#dbeafe;color:#1e40af;font-size:10px;font-weight:750;line-height:1.2}.duplicate-section .data-count{background:#fef3c7;color:#92400e}.result{border:1px solid #fcd34d;border-left:4px solid #d97706;border-radius:8px;padding:10px;margin-top:8px;background:#fff}.result.direct{border-color:#fca5a5;border-left-color:#dc2626;background:#fffafa}.result.exact{border-color:#86efac;border-left-color:#16a34a;background:#f7fff9}.result-type{display:inline-block;margin-bottom:6px;padding:3px 7px;border-radius:4px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:800;letter-spacing:.04em}.result.direct .result-type{background:#fee2e2;color:#991b1b}.result.exact .result-type{background:#dcfce7;color:#166534}.result-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.result-heading h4{min-width:0;overflow-wrap:anywhere}.result-heading h4{font-size:12px}.result p{font-size:11px;line-height:1.45}.recovery-context{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}.map-title{grid-column:1/-1;color:#334155;font-size:11px;font-weight:750}.recovery-field{min-width:0;padding:7px 8px;border:1px solid #c7d8ee;border-radius:6px;background:#fff}.recovery-field span{display:block;color:#52647b;font-size:11px;font-weight:750;text-transform:uppercase;letter-spacing:.04em}.recovery-field b{display:block;margin-top:2px;color:#173866;font-size:12px;overflow-wrap:anywhere}.recovery-route{grid-column:1/-1;font-size:11px}.capture-toggle{min-height:36px;margin:1px 0 7px;padding:5px 8px;font-size:11px}.capture-content[hidden]{display:none}.data-heading h2{font-size:15px}.data-heading p{font-size:11px}.data-count{font-size:11px}.capture-note{font-size:11px}.capture-head{font-size:12px}.capture-state,.capture-meta{font-size:11px}.capture-row{font-size:11px}.capture-row strong{font-size:11px}.result-type{font-size:11px}.result p{font-size:11px}
        .matches-status{font-size:12px;line-height:1.45;margin:4px 0 10px;color:#475569}.matches-open{width:100%;justify-content:center;min-height:42px;font-size:13px}.matches-panel{margin-top:10px;border:1px solid #b7c9e1;border-radius:9px;overflow:hidden;background:#f5f8fc}.matches-panel[hidden]{display:none}.matches-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#092554;color:#fff}.matches-panel-head h3{margin:0;font-size:15px;line-height:1.35}.matches-dialog-summary{margin-top:3px;color:#d7e7ff;font-size:12px}.matches-close{min-width:72px;min-height:36px;justify-content:center;background:#fff;color:#173866}.matches-results{display:grid;gap:10px;max-height:320px;overflow:auto;padding:12px;overscroll-behavior:contain}.matches-results .result{margin:0;padding:13px}.matches-results .result-heading h4{font-size:14px}.matches-results .result p{font-size:12px;line-height:1.5}.match-rank{display:inline-flex;margin:0 7px 6px 0;padding:3px 7px;border-radius:5px;background:#e6eef9;color:#173866;font-size:11px;font-weight:750}
        ${root.PickerBookmarkRobot.css}
      </style>
      <div class="shell" data-state="ready">
        <div class="bot-status" hidden><span class="bot-progress" role="status" aria-live="polite"></span><button class="quick-pause" aria-label="Pause searches" title="Pause after the current search finishes">Pause</button><button class="quick-stop" aria-label="Stop searches">Stop</button></div>
        <div class="quick-searches" aria-label="Automation searches"><button class="quick-search" data-search="banner" title="Banner searches with city and ZIP" aria-label="Banner searches">B</button><button class="quick-search" data-search="bannerState" title="Banner + State search" aria-label="Banner + State search">BS</button><button class="quick-search" data-search="address" title="Address searches" aria-label="Address searches">A</button><button class="quick-search" data-search="phone" title="Phone search" aria-label="Phone search">P</button><button class="quick-search" data-search="store" title="Store number search" aria-label="Store number search">S</button><button class="quick-search" data-search="all" title="All Search" aria-label="All Search">All</button></div>
        <button class="bot" title="Open Picker Bookmark v1" aria-label="Open Picker Bookmark v1">
          ${root.PickerBookmarkRobot.svg}
        </button>
        <section class="panel" aria-label="Picker Bookmark v1">
          <div class="head"><img class="logo" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAeASURBVFhH7Zfbj1tXFcbdNjNj+/jc7zefc3yZ8X3G9kw8k3gumYRMJ5kkQEgpJCqipKWkqWjS0kgol6IqbdJASwtp1QdoCYEHICAVqYDaKi0EFR1PlEKqooCAB5D6F/D8ob2PZyYZm4gH3mBLn2xZltfvrPWttZdjsf+fW47Iy17tKS1ovKv69VDzG6GWaYRauhLqmWZo13eHdutA6M0+FFqVbaGZbYZmrkVl5Se72hTaI5sjFdpUbnE6TJdm33UK06d53hPWR40Oz4tKuvZ7LWhCcspUolWAZJegVxdhbfwszLE90PJtqF4DqjcG1a9D8xvQAqIm9AzROPTMBIzsRhjZFszcJJWV3wSvshVuceY655Sk9eFjslN+WgvqSKkZcHoOnOJBcEehNfZBKX4MglmAoGUgGCOQrBIFk2wCWoFM5FaplHStq9EI0utC+gS6TiHskc1n18ePyW7tPcEqgNOyYOU0xMwk9OY9EJxaBGOO0IyIVhHizQArEF0A2V0DUNIrAGsQVn4KpCTr48cUp7rMmyNISS7ETAta41MUhtMy4I1hqv8GBCmHU2xfXR8/priVkCcBrQrUxj4amGhwSMXAgIzBQQVDQ0QqWDmgwVcgSAl4LQ8mZYHlbLC8Q8XLfgTRLQWRmWvBLkx31sePSXYEoI5+ApxVQkpOg9UymD56Ente/h6WXriAHc9fwK5vX0Buy16woreaCV7JIDOzD/NPX8TMiR+gffyHaJ/4Pqr7T0G2y1BoRgjEGDWmXWj3Aoh6NpRH5iHl55ASLTBiGnJQw5EbH2HhzLcw/fhpTD3yJOaOPwt/agdYyV8tB6dk4bWWMHX0OTQOnkHtvqcw9cR3sHTxH1C8OmSn3C3HKO2O/gB2MdTG9iIlB2CVgAIouTo+/9ZV+lkiZSDbvhtDCQ0pkZiysOoJUgZezSERV+GUW/DHpyE5o9j64jWowTj1yEp3kBa1hzf3AmilbaFS3A6GN5AiAIILJTuG+y9fh+RVYZYncc93fwTBGqEwpFWJaW82JsO5mDz4GBZOnYPkbcT8ix9AJXOF+KRrTDInrOGpXgB19JMh746BER2kZB9JwYXkV/GZS1cgZ8jnaSRYE7xVgDd7L/0OK3u3QJBAnJoHK3gwSnNon/4tLUEEEHUIGVZWvg+A2ToQsloOjOSCkT0agGRCDkbBqhkqRnQhZZrY/+t/Yv4bvwSnD4PhTQpwS4uaRTpJtdxUT4uSiWnlJ3sBrNaBkDg/SQCk9CpEkrSUEkQAggO9ugXbXngbzS+/hMXX/gi9uhUJRgZvrIMgMvK3zgmnQse22Q/AbO1fZkQbSdHpgSCZoMbkLZjNRcw//zY23Mkgt/QwFi/+HZnFQ0gkRfB6jprzdsOKDqN8qxdAKy8sk8CJLkA/iCRrwJn8OGbPvYkkbyMeF6DVtmH+5RuoPvASGM4Ap/i3hSAXmJnrA8Dr2ZCRfSSEtSyQ18GETEEIRCKlwZ3+NKZP/wIJVgerZZFkdXBGHhPHf4XmsTfAGcNgJZeWg5PdLsgKRIkOo38DkA/J0yYEi0IkeAuskcPk0W+Cs0aQFF0kkgq8LZ/DpidfRzyprJozmVJADNw8/g7a5z+CPDID0akif+95iHYZIvXGGoCe3dgPIBcmpfQqwBCrQ0iXsffSnyB6o4izOgbuvAvB9gfR+uolbLhjkJpP8JsYP3EZEyffwejR11H+0mtQhjdBykyifurPEJ0aBCO/akwyDc3bAcR5k0IQAM4pYenVq+DsYTBGBdqWk8juOoLaF8/Dmb0f6fkHKMTk2Q/hbj2E+MAApNJu6Jsfgeg1UHn8GgS7Al4nAJEnCICeHe8DoGVDUncCEOcJgEYBdrz6Plg9i4SchVD/AvyFQ2ifCzF7/m+YOnMN8TgPZ/ZBjB27jPhgHHJ5N9TmfXSZKT/2hy5AtjsrCtE0DPoAsARAdBDnDAoxlNLAKD52XriBhVc6mPv6b9D+2s8x/8pfsPNngFSYQfXwjxHsPIaB2B0oHfopSoffQOXRyyg+/BbKT7yP4pHr4I08BVjZJ+g0DJr9AUgLDnF6NwsmhjgDYqYBo7Ed+tgC1Mo8/LsPw5k7iA2xu6DV96BxchmcXUb50TdR+cp7kIbnoFZ3Qa0uQcxM0aWGQnSXGtklw6gvQCZcMd9KFogGkzIGEyIGE1L0Pi5gKCmC+GUowaH40E8w8exfEex7DrxTA8OqYASTXums7Eb7pU4AItERHTR6AVKqvxyn5tN6IIgnVtvzpjmR4E2wdhW8P4F4nAMj2KutSUVXuuwahB6NZtWv965kKdX7HQEYTKkU4D+HMJDkjZ6x3RdCy0FySgSgdyllpPSZlBpgQ1LqQkSZID64GSSC6IIQiJ67ow8I3S+zIL+vBg0oXvXc+vixWIyTUor3AfkSyQRR9LRrQSJFgagUEsinP0z+T7AqedroSaOUR8ajN6VVoPeAkq59yLKWvD76yhEZJf0MqwVXWDXosBpRlorXch1eX1G+I5hEw5GsQkekKnZEu9iR7FJHsssdySl3FKJ0taN4tSuSWzkb47jef0X/0+dfEVJKYXWYMOsAAAAASUVORK5CYII=" alt="Picker logo"><div><div class="title">Picker</div><div class="sub">Store verification assistant</div></div><span class="panel-state" data-status="ready">Ready</span><button class="btn close" data-icon="close" aria-label="Close panel"></button></div>
          <div class="scroll"><div class="source"><strong class="source-name">Reading source</strong><div class="meta source-meta"></div><div class="recovery-context" aria-label="Recovery mapping"><div class="map-title">Recovery mapping</div><div class="recovery-field"><span>Batch ID</span><b class="recovery-batch">Not captured yet</b></div><div class="recovery-field"><span>Match Filter</span><b class="recovery-filter">Not captured yet</b></div><div class="meta recovery-route"></div></div></div><div class="fields"></div><div class="notice" role="status">Ready.</div><div class="label">Verification controls</div><div class="progress"><div class="fill"></div></div><div class="meta progress-text"></div><div class="grid controls"><button class="btn primary run" data-icon="play">Run All Checks</button><button class="btn" data-search="banner">Banner</button><button class="btn" data-search="bannerState">Banner + State</button><button class="btn" data-search="address">Address</button><button class="btn" data-search="phone">Phone</button><button class="btn" data-search="store">Store</button><button class="btn retry" data-icon="refresh">Retry Incomplete</button><button class="btn pause" data-icon="pause">Pause</button><button class="btn cancel" data-icon="square">Cancel</button><button class="btn recover">Recover last GSRS screen</button></div><div class="label">Store research tools</div><div class="grid"><button class="btn google-search" data-icon="search">Google Search</button><button class="btn google-banner-state" data-icon="search">Google Banner + State</button><button class="btn google-banner-city" data-icon="search">Google Banner + City</button><button class="btn address-search" data-icon="search">Google Address Search</button><button class="btn map-search" data-icon="map">Map Address Search</button><button class="btn copy-store" data-icon="copy">Copy Store Data</button></div><section class="data-section captured-section"><div class="data-heading"><div><h2>Raw GSRS captures</h2><p>Collected rows by search · raw, not ranked</p></div><span class="data-count capture-count">0 rows</span></div><div class="capture-note">Captured source rows appear here as each query finishes. These are separate from the duplicate candidates below.</div><button class="btn capture-toggle" type="button" aria-expanded="true">Hide raw captures</button><div class="capture-content"><div class="captures" role="log" aria-live="polite"></div></div></section><section class="data-section duplicate-section"><div class="data-heading"><div><h2>Matches found (TDs)</h2><p>All ranked records from the completed searches</p></div><span class="data-count result-count">0 matches</span></div><p class="matches-status">Run checks to collect and rank matching TDs.</p><button class="btn matches-open" type="button" disabled>Waiting for all searches</button><section class="matches-panel" hidden aria-label="Ranked matches"><div class="matches-panel-head"><div><h3>Matches found (TDs)</h3><div class="matches-dialog-summary"></div></div><button class="btn matches-close" type="button" aria-label="Hide matches">Hide</button></div><div class="matches-results" role="list" aria-live="polite"></div></section></section></div>
          <div class="actions"><button class="btn danger kill" data-icon="power">Kill Bot</button></div>
        </section>
      </div>`;
    const ICONS = {
      close:'<path d="M18 6 6 18M6 6l12 12"/>',
      play:'<path d="m5 3 14 9-14 9V3z"/>',
      refresh:'<path d="M20 6v6h-6M4 18v-6h6"/><path d="M18.5 9A7 7 0 0 0 6.2 5.2L4 7m16 10-2.2 1.8A7 7 0 0 1 5.5 15"/>',
      pause:'<path d="M8 5v14M16 5v14"/>',
      square:'<rect width="14" height="14" x="5" y="5" rx="1"/>',
      search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
      map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6zM9 3v15M15 6v15"/>',
      copy:'<rect width="13" height="13" x="8" y="8" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      power:'<path d="M12 2v10M18.4 6.6a8 8 0 1 1-12.8 0"/>'
    };
    const iconSvg = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
    const decorateIcons = scope => scope.querySelectorAll('[data-icon]').forEach(button => { if(button.querySelector('svg'))return; const label=button.textContent.trim(); button.innerHTML=iconSvg(button.dataset.icon); if(label){const span=document.createElement('span');span.className='button-label';span.textContent=label;button.appendChild(span);} });
    const setButtonLabel = (button, label) => { const span=button.querySelector('.button-label'); if(span)span.textContent=label; else button.textContent=label; };
    decorateIcons(shadow);
    document.documentElement.appendChild(host);
    const $ = selector => shadow.querySelector(selector);
    const shell = $('.shell');
    const panel = $('.panel');
    const EMPTY_SOURCE = {}, EMPTY_RESULTS = [];
    let renderedSourceKey,renderedResults,renderedEmptyStatus,renderedCaptureKey='',availablePlan=[],renderFrame=null,pendingState,positioned=false,anchorKey='',activeSearchKey=null;
    let capturesCollapsed=false,captureAutoCollapsed=false,captureRunExpanded=false;
    let resultsDialogOpen=false,resultsDialogShownForRun=false,resultRunActive=false;
    let open = false;
    let state = store.get() || {};
    let drag = null;
    let suppressClick = false;
    let motionTimer = null;
    let previousStatus = null;
    let killing = false;
    let killed = false;
    let killTimer = null;
    let recoveryTask = null;
    const robot = $('#astrobot-svg');
    const motionStates = ['idle','blinking','waving','thinking','celebrating','dragging','landing','killing'];
    const restingMotion = () => ['running','waiting'].includes(state.status) ? 'thinking' : ['paused','error','incomplete'].includes(state.status) ? 'blinking' : 'idle';
    function animateRobot(name, duration = 0) {
      if (killing && name !== 'killing') return;
      window.clearTimeout(motionTimer);
      robot.classList.remove(...motionStates.map(value => `state-${value}`));
      robot.classList.add(`state-${name}`);
      robot.dataset.motion = name;
      if (duration) motionTimer = window.setTimeout(() => animateRobot(restingMotion()), duration);
    }
    lifecycle.add(() => window.clearTimeout(motionTimer));

    const address = () => [state.source?.address, state.source?.city, state.source?.state, state.source?.zip].filter(Boolean).join(', ');
    const cleanStoreCopy = values => values.map(value => String(value ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    const copy = async text => {
      try { await window.navigator.clipboard.writeText(String(text || '')); $('.notice').textContent = 'Copied to clipboard.'; }
      catch { $('.notice').textContent = 'Copy failed. Select the visible text and copy it manually.'; }
    };
    const position = () => {
      const rect = $('.bot').getBoundingClientRect();
      const nextAnchorKey=[rect.left,rect.top,rect.width,rect.height,window.innerWidth,window.innerHeight].join('|');
      if(nextAnchorKey!==anchorKey){
      anchorKey=nextAnchorKey;
      shell.style.setProperty('--toolbar-offset','0px');
      const toolbarRect = $('.quick-searches').getBoundingClientRect();
      const toolbarOffset = toolbarRect.left < 6 ? 6 - toolbarRect.left : toolbarRect.right > window.innerWidth - 6 ? window.innerWidth - 6 - toolbarRect.right : 0;
      shell.style.setProperty('--toolbar-offset',`${toolbarOffset}px`);
      shell.classList.toggle('status-right', rect.left < 310);
      }
      if (!open) return;
      const placement = Layout.computePanelPlacement(rect, { width: 430, height: Math.min(680, panel.scrollHeight || 680) }, { width: window.innerWidth, height: window.innerHeight });
      Object.assign(panel.style, { left: `${placement.left}px`, top: `${placement.top}px`, width: `${placement.width}px`, maxHeight: `${placement.maxHeight}px` });
    };
    function render(next) {
      state = next || {};
      shell.dataset.state = state.status || 'ready';
      const currentSearchKey=['running','waiting'].includes(state.status)&&state.activeQuery?`${state.searchGroup||''}:${state.activeQuery.id||state.activeQuery.queryId||state.activeQuery.label||''}`:null;
      if(currentSearchKey!==activeSearchKey){activeSearchKey=currentSearchKey;if(currentSearchKey&&open)closePanel();}
      if (!drag && state.status !== previousStatus) animateRobot(state.status === 'completed' ? 'celebrating' : restingMotion(), state.status === 'completed' ? 2400 : 0);
      previousStatus = state.status;
      const source = state.source || EMPTY_SOURCE;
      const sourceKey=JSON.stringify([state.profile,source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone]);
      const sourceChanged=sourceKey!==renderedSourceKey;
      if(sourceChanged){capturesCollapsed=false;captureAutoCollapsed=false;captureRunExpanded=false;resultsDialogOpen=false;resultsDialogShownForRun=false;resultRunActive=false;}
      if(state.status==='running'&&!resultRunActive){resultsDialogOpen=false;resultsDialogShownForRun=false;resultRunActive=true;}
      if(state.resultsReady===true&&!resultsDialogShownForRun){resultsDialogOpen=(state.results||[]).length>0;resultsDialogShownForRun=true;resultRunActive=false;}
      if(['incomplete','cancelled','error','ready'].includes(state.status)&&state.resultsReady!==true)resultRunActive=false;
      $('.matches-panel').hidden=!resultsDialogOpen;
      if(state.status==='running'&&!captureRunExpanded){capturesCollapsed=false;captureAutoCollapsed=false;captureRunExpanded=true;}
      if(state.status==='completed'&&!captureAutoCollapsed){capturesCollapsed=true;captureAutoCollapsed=true;captureRunExpanded=false;}
      if(['ready','incomplete','error'].includes(state.status))captureRunExpanded=false;
      const captureContent=$('.capture-content'),captureToggle=$('.capture-toggle');
      captureContent.hidden=capturesCollapsed;
      captureToggle.textContent=capturesCollapsed?'Show raw captures':'Hide raw captures';
      captureToggle.setAttribute('aria-expanded',String(!capturesCollapsed));
      const statusLabels={ready:'Ready',running:'Running',waiting:'Waiting',paused:'Paused',completed:'Complete',incomplete:'Needs attention',error:'Manual screen required'};
      $('.panel-state').textContent=statusLabels[state.status]||'Ready';
      $('.panel-state').dataset.status=state.status||'ready';
      if(sourceChanged){
      renderedSourceKey=sourceKey;
      availablePlan=state.source?Engine.createSearchPlan(state.source):[];
      $('.source-name').textContent = source.bannerName || 'Manual screen required';
      $('.source-meta').textContent = [state.profile === 'retailSync' ? 'Retail' : 'Store', source.storeNumber && `Store #${source.storeNumber}${source.storeNumberInferred ? ' (from banner)' : ''}`, address()].filter(Boolean).join(' · ');
      const fields = $('.fields'); fields.textContent = '';
      [['bannerName','Banner'],['storeNumber','Store #'],['address','Address'],['city','City'],['state','State'],['zip','ZIP'],['phone','Phone']].forEach(([key,label]) => { const button=document.createElement('button'); button.className='field'; button.dataset.copy=key; button.disabled=!source[key]; button.innerHTML=`<span>${label}</span><b></b>`; button.querySelector('b').textContent=source[key]||'Not available'; fields.appendChild(button); });
      }
      const recoveryContext = state.recoveryContext || recovery?.context || {};
      const recoveryFilter = !recoveryContext.filterCaptured ? 'Not captured yet' : recoveryContext.noFilter ? 'No Filter Selected' : (recoveryContext.filterName || 'Not captured');
      $('.recovery-batch').textContent = recoveryContext.batchId || 'Not captured yet';
      $('.recovery-filter').textContent = recoveryFilter;
      $('.recovery-route').textContent = recoveryContext.targetUrl ? `Resume URL · ${recoveryContext.targetUrl}` : 'Resume URL appears after Picker captures this GSRS session.';
      const total = state.total || state.plan?.length || 0; const progress = state.progress || 0;
      const googleQuery = [source.bannerName, source.address, source.city, source.state, source.zip].filter(Boolean).join(' ');
      $('.fill').style.width = total ? `${Math.min(100, progress / total * 100)}%` : '0%';
      $('.progress-text').textContent = state.activeQuery ? `${progress}/${total} — ${state.activeQuery.label}` : `${progress}/${total} — ${state.status || 'ready'}`;
      const busy=['running','waiting','paused'].includes(state.status); $('.run').disabled=busy||!source.bannerName; $('.google-search').disabled=!googleQuery; $('.retry').disabled=busy||state.status!=='incomplete'; $('.pause').disabled=!busy; setButtonLabel($('.pause'),state.status==='paused'?'Continue':'Pause'); $('.cancel').disabled=!busy;
      $('.address-search').disabled=!address(); $('.map-search').disabled=!address(); $('.copy-store').disabled=!cleanStoreCopy([source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone]);
      $('.recover').disabled=busy||!recovery?.recover||!recoveryContext.batchId||!recoveryContext.filterCaptured;
      const progressLabel = root.PickerBookmarkProgress.describeProgress(state);
      $('.bot-progress').textContent = progressLabel;
      $('.bot-status').hidden = open || state.status === 'ready';
      $('.quick-stop').hidden = !busy;
      $('.quick-stop').disabled = !busy;
      $('.quick-pause').hidden = !busy;
      $('.quick-pause').textContent = state.status === 'paused' ? 'Continue' : 'Pause';
      $('.quick-pause').disabled = !busy;
      $('.quick-pause').setAttribute('aria-label', state.status === 'paused' ? 'Continue searches' : 'Pause searches');
      $('.quick-pause').title = state.status === 'paused' ? 'Continue remaining searches' : 'Pause after the current search finishes';
      $('.google-banner-state').disabled = !source.bannerName || !source.state;
      $('.google-banner-city').disabled = !source.bannerName || !source.city;
      $('.notice').textContent=state.diagnostic || (state.status === 'ready' ? 'Ready.' : state.status === 'completed' ? 'Checks complete.' : state.status === 'paused' ? 'Paused. The current search may finish; Continue resumes the remaining checks.' : 'Checking current record.');

      const queryGroups = {banner:['banner-exact-zip','banner-city','banner-wildcard-zip'],bannerState:['banner-state'],address:['address-city','address-state','address-zip','address-door'],phone:['phone'],store:['store-banner']};
      shadow.querySelectorAll('[data-search]').forEach(button => { const group=button.dataset.search; button.disabled=busy || !availablePlan.some(query => group==='all' || queryGroups[group]?.includes(query.type)); if(group==='store'){const query=availablePlan.find(query=>query.type==='store-banner');button.title=query?'Store #'+query.fields.storeNumber+' + '+query.fields.banner:'Store search requires a store number and a usable banner';} });
      const bannerPlan=availablePlan.filter(query=>queryGroups.banner.includes(query.type));
      const bannerPattern=state.source?Engine.wildcardWords(source.bannerName,'banner'):'';
      const bannerReason=busy?'A search is still running. Wait, pause, or stop it.'
        : !source.bannerName?'Picker did not read a banner from the selected record.'
        : !bannerPattern?'Banner cleanup left no usable business-name words.'
        : !bannerPlan.length?'Banner search needs a city or valid ZIP. Use Banner + State if state is available.'
        : '';
      shadow.querySelectorAll('[data-search="banner"]').forEach(button=>{
        button.title=bannerReason || 'GSRS banner searches: '+bannerPlan.map(query=>query.fields.banner+' · '+(query.fields.city || query.fields.zip || '')).join('; ');
      });
      if(!busy && state.source && !bannerPlan.length){
        $('.notice').textContent=[state.diagnostic,'Banner unavailable: '+bannerReason].filter(Boolean).join(' ');
      }
      const manualRequired = !state.source && !!state.diagnostic;
      $('.notice').dataset.tone = manualRequired ? 'warning' : 'info';
      $('.notice').setAttribute('role', manualRequired ? 'alert' : 'status');
      const observations = Array.isArray(state.observations) ? state.observations : [];
      const capturedRowCount = observations.reduce((count, item) => count + (Array.isArray(item.rows) ? item.rows.length : 0), 0);
      const capturedSearchCount = observations.filter(item => item.status === 'complete').length;
      $('.capture-count').textContent = `${capturedRowCount} row${capturedRowCount === 1 ? '' : 's'}`;
      $('.capture-count').title = `${capturedSearchCount} search${capturedSearchCount === 1 ? '' : 'es'} completed`;
      const liveQuery = ['waiting','paused'].includes(state.status) ? state.activeQuery : null;
      const captureKey = JSON.stringify([state.status,liveQuery?.id,observations.map(item=>[item.queryId,item.status,item.rows||[],item.diagnostic])]);
      if(captureKey!==renderedCaptureKey){
        renderedCaptureKey=captureKey;
        const captures=$('.captures');captures.textContent='';
        const addCapture=(label,statusText,status,rows=[],diagnostic='')=>{
          const card=document.createElement('article');card.className='capture';card.dataset.status=status;
          const head=document.createElement('div');head.className='capture-head';
          const title=document.createElement('strong');title.textContent=label;
          const stateText=document.createElement('span');stateText.className='capture-state';stateText.textContent=statusText;
          head.append(title,stateText);card.appendChild(head);
          if(status!=='searching'){
            const meta=document.createElement('div');meta.className='capture-meta';
            meta.textContent=status==='complete'?(rows.length?rows.length+' raw GSRS row'+(rows.length===1?'':'s')+' captured':'Search complete · no rows returned')
              :(rows.length?'Partial capture · '+rows.length+' row'+(rows.length===1?'':'s')+' before this search stopped':'No result rows captured');
            card.appendChild(meta);
          }
          rows.forEach((row,index)=>{
            const item=document.createElement('div');item.className='capture-row';
            const name=document.createElement('strong');name.textContent=row.bannerName||row.storeName||('SL_ID '+(row.slId||'Unknown candidate'));
            const detail=document.createElement('span');
            detail.textContent=[row.slId&&('SL_ID '+row.slId),row.storeNumber&&('Store #'+row.storeNumber),[row.address,row.city,row.state,row.zip].filter(Boolean).join(', '),row.phone].filter(Boolean).join(' · ')||('Candidate '+(index+1));
            item.append(name,detail);card.appendChild(item);
          });
          if(diagnostic){const detail=document.createElement('div');detail.className='capture-diagnostic';detail.textContent=diagnostic;card.appendChild(detail);}
          captures.appendChild(card);
        };
        if(liveQuery)addCapture(liveQuery.label||liveQuery.id||'Current search',state.status==='paused'?'Paused · current search may finish':'Searching · waiting for GSRS results','searching');
        observations.forEach((item,index)=>{
          const rows=Array.isArray(item.rows)?item.rows:[];
          const complete=item.status==='complete';
          addCapture(item.query?.label||item.query?.id||('Search '+(index+1)),complete?'Captured':item.status==='cancelled'?'Stopped':'Incomplete',complete?'complete':'incomplete',rows,item.diagnostic||'');
        });
        if(!liveQuery&&!observations.length){
          const empty=document.createElement('div');empty.className='empty';empty.textContent='Captured rows for each search will appear here.';captures.appendChild(empty);
        }
        if(liveQuery||observations.length){
          const scrollArea=$('.scroll');
          scrollArea.scrollTop+=captures.getBoundingClientRect().top-scrollArea.getBoundingClientRect().top;
          captures.scrollTop=captures.scrollHeight;
        }
      }
      if(state.status==='completed'&&observations.length){
        $('.capture-note').textContent='All planned searches were captured. Comparison and ranking are complete below.';
      }else if(['running','waiting','paused'].includes(state.status)){
        $('.capture-note').textContent='The next search waits until the current result table settles. Captures stay unranked until the search plan finishes.';
      }else{
        $('.capture-note').textContent='Raw GSRS rows appear here by search. These captures are separate from the compared duplicate candidates below.';
      }
      const nextResults=state.results || EMPTY_RESULTS;
      $('.result-count').textContent = `${nextResults.length} match${nextResults.length === 1 ? '' : 'es'}`;
      $('.matches-open').disabled=state.resultsReady!==true||nextResults.length===0;
      $('.matches-open').textContent=state.resultsReady===true?(nextResults.length?`View ${nextResults.length} ranked match${nextResults.length===1?'':'es'}`:'No matches found'):'Waiting for all searches';
      $('.matches-status').textContent=state.resultsReady===true?(nextResults.length?'All completed search rows were combined and ranked.':'Searches are complete; no matching TDs were found.'):'The ranked list opens after every planned search has finished.';
      $('.matches-dialog-summary').textContent=state.resultsReady===true?`${nextResults.length} ranked match${nextResults.length===1?'':'es'} · showing every matching record in rank order.`:'Collecting all search results…';
      if(sourceChanged || renderedResults!==nextResults || (!nextResults.length && renderedEmptyStatus!==state.status)){
      renderedResults=nextResults;renderedEmptyStatus=state.status;
      const results=$('.matches-results'); results.textContent='';
      (state.results||[]).forEach((item,index)=>{ const candidate=item.candidate||item; const card=document.createElement('article'); card.className=`result ${item.directMatch?'direct':String(item.classification||'').startsWith('Exact')?'exact':''}`; card.setAttribute('role','listitem'); card.innerHTML=`<span class="match-rank">Rank ${index+1}</span><span class="result-type">MATCH FOUND · TD</span><div class="result-heading"><h4></h4><span class="record-status"></span></div><p class="kind"></p><p class="where"></p><p class="why"></p><p class="conflicts"></p><div class="result-actions"><button class="btn" data-icon="search" data-search-td="${index}">Search TD</button><button class="btn" data-icon="copy" data-result="td" data-index="${index}">TD Copy</button><button class="btn" data-icon="copy" data-result="full" data-index="${index}">Full Copy</button></div>`; const rawStatus=Engine.cleanText(candidate.storeStatus || candidate.copyFields?.find(field => /^(?:STORE_STATUS|SL_STORE_STATUS|RS_STORE_STATUS|STATUS)$/i.test(field.header))?.value); const pill=card.querySelector('.record-status'); const statusKey=rawStatus.toLowerCase().replace(/[^a-z]/g,''); const knownStatus={open:'Open',closed:'Closed',unverified:'Unverified',unverifyed:'Unverified',duplicate:'Duplicate'}; pill.textContent=knownStatus[statusKey] || rawStatus || 'Status unavailable'; pill.dataset.status=statusKey==='unverifyed'?'unverified':statusKey; pill.title=rawStatus ? `Record status: ${rawStatus}` : 'Record status was not provided'; card.querySelector('h4').textContent=candidate.bannerName||`SL_ID ${candidate.slId||'Unknown'}`; card.querySelector('.kind').textContent=item.classification||'Potential duplicate'; card.querySelector('.where').textContent=[candidate.address,candidate.city,candidate.state,candidate.zip].filter(Boolean).join(', '); const explanation=Engine.explainCandidate(state.source,item); card.querySelector('.why').textContent=explanation.summary; card.querySelector('.conflicts').textContent=explanation.conflicts.join('; '); const validTd=/^\d+$/.test(String(candidate.slId||'')); card.querySelector('[data-search-td]').disabled=busy||state.resultsReady!==true||!validTd; card.querySelector('[data-result="td"]').disabled=!Engine.formatTdCopy(candidate); card.querySelector('[data-result="full"]').disabled=!Engine.formatFullCopy(candidate); decorateIcons(card); results.appendChild(card); });
      if (!(state.results||[]).length) { const empty=document.createElement('div');empty.className='empty';empty.textContent=state.resultsReady?'No matching TDs were found in the completed searches.':['running','waiting','paused'].includes(state.status)?'The ranked list appears after every planned search finishes.':state.status==='incomplete'&&observations.length?'Some searches are incomplete. Retry them to collect and rank all available TDs.':'Run checks to see ranked matches.';results.appendChild(empty); }
      }
      $('.matches-results').querySelectorAll('[data-search-td]').forEach(button=>{
        const item=nextResults[Number(button.dataset.searchTd)];
        const candidate=item?.candidate||item||{};
        button.disabled=busy||state.resultsReady!==true||!/^\d+$/.test(String(candidate.slId||''));
      });
      if(open || !positioned){position();positioned=true;}
    }
    function safeRender(next){
      try{render(next);}catch(error){
        renderedSource=undefined;renderedResults=undefined;
        const notice=$('.notice');if(notice){notice.textContent='The panel could not update. Close and reopen Picker, then retry.';notice.dataset.tone='warning';}
      }
    }
    const unsubscribe=store.subscribe(next=>{
      pendingState=next;
      if(!positioned){safeRender(next);return;}
      if(renderFrame!=null)return;
      renderFrame=window.requestAnimationFrame(()=>{renderFrame=null;if(!killing)safeRender(pendingState);});
    });
    lifecycle.add(unsubscribe);
    lifecycle.add(()=>window.cancelAnimationFrame?.(renderFrame));
    function openPanel() { if(killing)return; open=true; $('.bot-status').hidden=true; panel.classList.add('open'); window.requestAnimationFrame(position); }
    function closePanel() { open=false; panel.classList.remove('open'); $('.bot-status').hidden=state.status==='ready'; position(); }
    function finishKill() {
      if (killed) return;
      killed = true;
      recoveryTask?.cancel?.();
      window.clearTimeout(killTimer);
      host.remove();
      onKilled();
    }
    function kill({ immediate = false } = {}) {
      if (killed) return;
      if (killing) { if (immediate) finishKill(); return; }
      killing = true;
      drag = null;
      closePanel();
      host.style.pointerEvents = 'none';
      $('.bot').disabled = true;
      animateRobot('killing');
      // Stop searches, observers, listeners and idle timers immediately; keep only the visual farewell.
      controller.destroy();
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (immediate || reducedMotion) finishKill();
      else killTimer = window.setTimeout(finishKill, 1700);
    }
    lifecycle.listen(document, 'pointerdown', event => {
      if (open && !event.composedPath().includes(host)) closePanel();
    }, {capture:true});
    lifecycle.listen(document, 'keydown', event => { if(event.key==='Escape'&&open)closePanel(); });
    lifecycle.listen(shadow, 'click', event => {
      const target=event.target.closest('button'); if(!target)return;
      if(target.classList.contains('bot')) { if(suppressClick){suppressClick=false;return;} animateRobot('waving',1200); return open?closePanel():openPanel(); }
      if(target.classList.contains('close')) return closePanel();
      if(target.classList.contains('matches-open')) { if(state.resultsReady===true&&(state.results||[]).length){resultsDialogOpen=true;$('.matches-panel').hidden=false;} return; }
      if(target.classList.contains('matches-close')) { resultsDialogOpen=false;$('.matches-panel').hidden=true;return; }
      if(target.dataset.searchTd!=null) {
        const item=(state.results||[])[Number(target.dataset.searchTd)];
        const candidate=item?.candidate||item;
        if(!candidate?.slId)return;
        controller.searchTd(candidate.slId).then(result=>{if(result?.status!=='complete'&&result?.status!=='busy')$('.notice').textContent=result?.diagnostic||'The TD search did not complete.';}).catch(error=>{ $('.notice').textContent=`TD search failed: ${error.message}`; });
        return;
      }
      if(target.classList.contains('capture-toggle')) { capturesCollapsed=!capturesCollapsed; shadow.querySelector('.capture-content').hidden=capturesCollapsed; target.textContent=capturesCollapsed?'Show raw captures':'Hide raw captures'; target.setAttribute('aria-expanded',String(!capturesCollapsed)); return; }
      if(target.classList.contains('quick-stop')) { controller.cancel(); return; }
      if(target.dataset.search || target.classList.contains('run') || target.classList.contains('retry')) { if(open)closePanel(); return controller.run(target.dataset.search || (target.classList.contains('retry') ? store.get()?.searchGroup || 'all' : 'all'),target.classList.contains('retry')).catch(error=>{ $('.notice').textContent=error.message; $('.bot').title=error.message; }); }
      if(target.classList.contains('pause') || target.classList.contains('quick-pause')) return store.get()?.status==='paused'?controller.resume():controller.pause();
      if(target.classList.contains('cancel')) return controller.cancel();
      if(target.classList.contains('kill')) return kill();
      if(target.classList.contains('recover')) {
        recoveryTask?.cancel?.();
        recoveryTask = recovery?.recover((message, error) => { $('.notice').textContent = message; $('.notice').dataset.error = error ? 'true' : 'false'; });
        return;
      }
      if(target.dataset.copy) return copy(state.source?.[target.dataset.copy]);
      if(target.classList.contains('google-banner-state') || target.classList.contains('google-banner-city')) {
        const source=state.source||{};
        const location=target.classList.contains('google-banner-state')?source.state:source.city;
        if(!source.bannerName || !location)return;
        const query=[source.bannerName,location].join(' ');
        if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(query)}`)) $('.notice').textContent='Allow popups to open Google Search.';
        return;
      }
      if(target.classList.contains('google-search')) { const source=state.source||{}; const query=[source.bannerName,source.address,source.city,source.state,source.zip].filter(Boolean).join(' '); if (!query) return; if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(query)}`)) $('.notice').textContent='Allow popups to open Google Search.'; return; }
      if(target.classList.contains('copy-store')) { const source=state.source||{}; return copy(cleanStoreCopy([source.bannerName,source.storeNumber,source.address,source.city,source.state,source.zip,source.phone])); }
      if(target.classList.contains('address-search')) { if(!controller.openExternal(`https://www.google.com/search?q=${encodeURIComponent(address())}`)) $('.notice').textContent='Allow popups to open the address search.'; return; }
      if(target.classList.contains('map-search')) { if(!controller.openExternal(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address())}`)) $('.notice').textContent='Allow popups to open Maps.'; return; }
      if(target.dataset.result){ const item=(state.results||[])[Number(target.dataset.index)]; const candidate=item?.candidate||item; return copy(target.dataset.result==='td'?Engine.formatTdCopy(candidate):Engine.formatFullCopy(candidate)); }
    });
    lifecycle.listen($('.bot'), 'pointerdown', event => {
      if (event.button !== 0) return;
      suppressClick=false;
      drag={x:event.clientX,y:event.clientY,lastX:event.clientX,right:parseFloat(host.style.right)||18,bottom:parseFloat(host.style.bottom)||18,moved:false};
      animateRobot('dragging');
      $('.bot').setPointerCapture?.(event.pointerId);
    });
    lifecycle.listen($('.bot'), 'pointermove', event => {
      if(!drag)return;
      const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      closePanel();
      robot.style.setProperty('--tilt-deg',`${Math.max(-28,Math.min(28,-(event.clientX-drag.lastX)*1.65))}deg`);
      drag.lastX=event.clientX;
      host.style.right=`${Math.max(6,Math.min(window.innerWidth-140,drag.right-dx))}px`;
      host.style.bottom=`${Math.max(6,Math.min(window.innerHeight-190,drag.bottom-dy))}px`;
      position();
    });
    function endDrag() {
      if(!drag)return;
      suppressClick=drag.moved;
      drag=null;
      robot.style.setProperty('--tilt-deg','0deg');
      animateRobot('landing',620);
    }
    lifecycle.listen($('.bot'), 'pointerup', endDrag);
    lifecycle.listen($('.bot'), 'pointercancel', endDrag);
    lifecycle.listen($('.bot'), 'lostpointercapture', endDrag);
    lifecycle.listen($('.bot'), 'pointerenter', () => { if(!drag && restingMotion()==='idle')animateRobot('waving',1200); });
    lifecycle.listen(window, 'pointermove', event => {
      if(drag)return;
      const rect=$('.bot').getBoundingClientRect();
      robot.style.setProperty('--gaze-x',`${Math.max(-3,Math.min(3,(event.clientX-rect.left-rect.width/2)/30))}px`);
      robot.style.setProperty('--gaze-y',`${Math.max(-2,Math.min(2,(event.clientY-rect.top-rect.height/2)/30))}px`);
    }, { passive:true });
    lifecycle.listen($('.bot'), 'pointerleave', () => { robot.style.setProperty('--gaze-x','0px'); robot.style.setProperty('--gaze-y','0px'); });
    if (state.source) animateRobot('waving',1400);
    else animateRobot(restingMotion());
    lifecycle.listen(window, 'resize', position, { passive:true });
    return { open: openPanel, destroy: kill };
  }
  root.PickerBookmarkBot = { mount };
})(typeof globalThis !== 'undefined' ? globalThis : this);
(function (root) {
  function launch() {
    let lifecycle,store,controller,instance;
    try {
      document.getElementById?.('picker-bookmark-startup-error')?.remove();
      const existing = window.__pickerBookmarkV1;
      if (existing) { existing.kill({ immediate: true }); }
      lifecycle = root.PickerBookmarkLifecycle.create({onError(error){
        try{controller?.cancel();}catch{}
        const message=String(error?.message || 'An action could not finish').split(/[\r\n]/)[0].slice(0,180);
        store?.set({status:'incomplete',activeQuery:null,diagnostic:`Action stopped safely: ${message}. Retry the action.`});
      }});
      store = root.PickerBookmarkStore.create({ status:'ready',results:[],observations:[] },{onError:lifecycle.reportError});
      controller = root.PickerBookmarkController.create({ document, window, store, lifecycle });
      const recovery = root.PickerBookmarkRecovery?.create({ document, window }) || null;
      if (recovery) {
        recovery.subscribe?.(recoveryContext => store.set({ recoveryContext }));
        lifecycle.add(() => recovery.dispose?.());
      }
      controller.scan();
      let bot;
      instance = { open(){ controller.refresh(); bot.open(); }, kill(options){ bot.destroy(options); } };
      bot = root.PickerBookmarkBot.mount({ document, window, store, controller, lifecycle, recovery, onKilled(){ if (window.__pickerBookmarkV1 === instance) delete window.__pickerBookmarkV1; } });
      window.__pickerBookmarkV1 = instance;
      bot.open();
      return instance;
    } catch {
      try{controller?.destroy();}catch{}
      try{lifecycle?.dispose();store?.destroy();}catch{}
      if(window.__pickerBookmarkV1===instance)delete window.__pickerBookmarkV1;
      try {
        document.getElementById?.('picker-bookmark-v1-host')?.remove();
        const notice=document.createElement('div');
        notice.id='picker-bookmark-startup-error';notice.setAttribute('role','alert');
        notice.style.cssText='position:fixed;right:18px;bottom:18px;max-width:320px;padding:14px;border:1px solid #f59e0b;border-radius:8px;background:#fffbeb;color:#78350f;z-index:2147483647;font:13px Segoe UI,sans-serif';
        notice.textContent='Picker could not start. Refresh the Manual screen and launch your bookmark again. ';
        const dismiss=document.createElement('button');dismiss.textContent='Dismiss';dismiss.onclick=()=>notice.remove();notice.appendChild(dismiss);
        document.documentElement.appendChild(notice);
      } catch {}
      return null;
    }
  }
  function kill() { window.__pickerBookmarkV1?.kill(); }
  root.PickerBookmarkV1 = { launch, kill };
  launch();
})(typeof globalThis !== 'undefined' ? globalThis : this);
