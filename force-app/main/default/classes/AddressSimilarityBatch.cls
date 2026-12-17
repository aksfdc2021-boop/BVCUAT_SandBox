public class AddressSimilarityBatch implements Database.Batchable<SObject>, Database.Stateful {

    public Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator([
            SELECT Id, ADDRESS1__c, ADDRESS2__c
            FROM AddressBook__c
            WHERE ADDRESS1__c != null
        ]);
    }

    public void execute(Database.BatchableContext bc, List<AddressBook__c> scope) {

        Map<Id, String> updateMap = new Map<Id, String>();

        for (Integer i = 0; i < scope.size(); i++) {

            AddressBook__c rec1 = scope[i];
            String addr1 = normalize(rec1.ADDRESS1__c + ' ' + rec1.ADDRESS2__c);

            for (Integer j = i + 1; j < scope.size(); j++) {

                AddressBook__c rec2 = scope[j];
                String addr2 = normalize(rec2.ADDRESS1__c + ' ' + rec2.ADDRESS2__c);

                Integer percent = getMatchPercentage(addr1, addr2);
                String code = getCode(percent);

                if (code != null) {
                    updateMap.put(rec1.Id, code);
                    updateMap.put(rec2.Id, code);
                }
            }
        }

        List<AddressBook__c> updates = new List<AddressBook__c>();

        for (Id recId : updateMap.keySet()) {
            updates.add(new AddressBook__c(
                Id = recId,
                AI_short_code__c = updateMap.get(recId)
            ));
        }

        if (!updates.isEmpty()) {
            Database.update(updates, false);
        }
    }

    public void finish(Database.BatchableContext bc) {
        System.debug('Similarity matching completed');
    }

    // Normalize
    private String normalize(String input) {
        if (input == null) return '';
        input = input.toLowerCase().replaceAll('[^a-z0-9 ]', '');
        return input;
    }

    // Match %
    private Integer getMatchPercentage(String a, String b) {

        Set<String> setA = new Set<String>(a.split(' '));
        Set<String> setB = new Set<String>(b.split(' '));

        Integer match = 0;

        for (String word : setA) {
            if (setB.contains(word)) match++;
        }

        Integer total = Math.max(setA.size(), setB.size());
        if (total == 0) return 0;

        return (match * 100) / total;
    }

    // Code mapping
    private String getCode(Integer percent) {

        if (percent == 100) return '001';
        else if (percent >= 90) return '002';
        else if (percent >= 80) return '003';
        else if (percent >= 70) return '004';
        else if (percent >= 60) return '005';
        else if (percent >= 50) return '006';

        return null;
    }
}