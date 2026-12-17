public without sharing class FinalShippingShortCodeBatch 
        implements Database.Batchable<SObject>, Database.Stateful {

    Map<Id, String> customerPrefix   = new Map<Id, String>();
    Map<String, String> comboToCode  = new Map<String, String>();
    Map<Id, Integer> customerCounter = new Map<Id, Integer>();
    Set<String> usedPrefixes         = new Set<String>();

    public Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator([
            SELECT Id, Name, PINCODE__c, Customer__c
            FROM AddressBook__c
            WHERE PINCODE__c != NULL
              AND Customer__c != NULL
              AND RecordType.Name = 'Shipping'
            ORDER BY Customer__c, PINCODE__c
        ]);
    }

    public void execute(Database.BatchableContext bc, List<SObject> scope) {

        List<AddressBook__c> updList = new List<AddressBook__c>();

        for (SObject s : scope) {
            AddressBook__c rec = (AddressBook__c) s;

            // One prefix per Customer
            if (!customerPrefix.containsKey(rec.Customer__c)) {
                customerPrefix.put(rec.Customer__c, generateNextPrefix());
                customerCounter.put(rec.Customer__c, 1);
            }

            // One code per Customer + Pincode
            String key = rec.Customer__c + '_' + rec.PINCODE__c;
            if (!comboToCode.containsKey(key)) {
                String seq = String.valueOf(customerCounter.get(rec.Customer__c)).leftPad(4, '0');
                comboToCode.put(key, customerPrefix.get(rec.Customer__c) + seq);
                customerCounter.put(rec.Customer__c, customerCounter.get(rec.Customer__c) + 1);
            }

            // Assign same code for same Customer + Pincode
            rec.AI_short_code__c = comboToCode.get(key);
            updList.add(rec);
        }

        if (!updList.isEmpty()) {
            Database.SaveResult[] results = Database.update(updList, false);
            for (Database.SaveResult sr : results) {
                if (!sr.isSuccess()) {
                    System.debug('FAILED: ' + sr.getId() + ' - ' + sr.getErrors()[0].getMessage());
                }
            }
        }
    }

    public void finish(Database.BatchableContext bc) {
        System.debug('Done. Unique codes: ' + comboToCode.size());
    }

    private String generateNextPrefix() {
        if (usedPrefixes.isEmpty()) {
            usedPrefixes.add('AAAA');
            return 'AAAA';
        }
        String last = '';
        for (String x : usedPrefixes) last = x;
        String next = incrementPrefix(last);
        usedPrefixes.add(next);
        return next;
    }

    private String incrementPrefix(String code) {
        List<String> chars = new List<String>();
        for (Integer i = 0; i < 4; i++) chars.add(code.substring(i, i + 1));
        Integer index = 3;
        while (index >= 0) {
            Integer ascii = chars[index].charAt(0);
            if (ascii < 90) {
                ascii++;
                chars[index] = String.fromCharArray(new List<Integer>{ ascii });
                break;
            } else {
                chars[index] = 'A';
                index--;
            }
        }
        return chars[0] + chars[1] + chars[2] + chars[3];
    }
}