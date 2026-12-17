public class MaharashtraAddressSimilarityBatch 
    implements Database.Batchable<SObject>, Database.Stateful {

    // Store normalized addresses
    Map<Id, String> normalizedMap = new Map<Id, String>();

    // PINCODE ⇒ List of records (for comparison grouping)
    Map<String, List<AddressBook__c>> pincodeMap = new Map<String, List<AddressBook__c>>();

    public Database.QueryLocator start(Database.BatchableContext bc) {

        List<AddressBook__c> allRecs = [
            SELECT Id, Name, PINCODE__c
            FROM AddressBook__c
            WHERE STATE__c = 'Maharashtra'
            AND Name != null
            AND PINCODE__c != null
            AND RecordType.DeveloperName = 'Shipping'
        ];

        // Pre-normalize + Group by pincode
        for (AddressBook__c r : allRecs) {

            normalizedMap.put(r.Id, normalize(r.Name));

            if (!pincodeMap.containsKey(r.PINCODE__c)) {
                pincodeMap.put(r.PINCODE__c, new List<AddressBook__c>());
            }

            pincodeMap.get(r.PINCODE__c).add(r);
        }

        return Database.getQueryLocator([
            SELECT Id, Name, PINCODE__c, AI_short_code__c
            FROM AddressBook__c
            WHERE STATE__c = 'Maharashtra'
            AND Name != null
            AND PINCODE__c != null
            AND RecordType.DeveloperName = 'Shipping'
        ]);
    }

    public void execute(Database.BatchableContext bc, List<AddressBook__c> scope) {

        Map<Id, AddressBook__c> updateMap = new Map<Id, AddressBook__c>();

        for (AddressBook__c rec1 : scope) {

            String addr1 = normalizedMap.get(rec1.Id);
            if (addr1 == null) continue;

            List<AddressBook__c> candidates = pincodeMap.get(rec1.PINCODE__c);
            if (candidates == null) continue;

            Integer bestMatch = 0;
            Integer comparisons = 0;

            for (AddressBook__c rec2 : candidates) {

                if (rec1.Id == rec2.Id) continue;

                if (comparisons > 50) break; // 🔥 CPU guard

                String addr2 = normalizedMap.get(rec2.Id);
                if (addr2 == null) continue;

                Integer percent = getMatchPercent(addr1, addr2);

                if (percent > bestMatch) bestMatch = percent;

                comparisons++;
            }

            rec1.AI_short_code__c = (bestMatch >= 60) ? 'SIMILAR' : 'LOW';

            updateMap.put(rec1.Id, rec1); // 🔥 removes duplicates
        }

        if (!updateMap.isEmpty()) {
            Database.update(updateMap.values(), false);
        }
    }

    public void finish(Database.BatchableContext bc) {
        System.debug('✔ Maharashtra Shipping Address Matching Completed Successfully');
    }

    // ---------------------------------------
    // NORMALIZATION LOGIC
    // ---------------------------------------
    private static String normalize(String input) {

        if (String.isBlank(input)) return '';

        input = input.toLowerCase().replaceAll('[^a-z0-9 ]', ' ');

        Map<String, String> wordMap = new Map<String, String>{
            'rd' => 'road', 'road' => 'road',
            'st' => 'street', 'street' => 'street',
            'ngr' => 'nagar', 'nagar' => 'nagar'
        };

        Set<String> removeWords = new Set<String>{
            'flat','floor','near','opp','plot','no','number','bldg','wing'
        };

        List<String> out = new List<String>();

        for (String w : input.split('\\s+')) {
            if (String.isBlank(w)) continue;
            if (wordMap.containsKey(w)) w = wordMap.get(w);
            if (!removeWords.contains(w)) out.add(w);
        }

        return String.join(out, ' ');
    }

    // ---------------------------------------
    // FUZZY MATCH % CALCULATION
    // ---------------------------------------
    private static Integer getMatchPercent(String a, String b) {

        if (String.isBlank(a) || String.isBlank(b)) return 0;

        List<String> listA = new List<String>(a.split(' '));
        List<String> listB = new List<String>(b.split(' '));

        Set<String> setA = new Set<String>(listA);
        Set<String> setB = new Set<String>(listB);

        Integer match = 0;

        for (String w : setA) {
            if (setB.contains(w)) match++;
        }

        Integer total = Math.min(setA.size(), setB.size());
        if (total == 0) return 0;

        return (match * 100) / total;
    }
}