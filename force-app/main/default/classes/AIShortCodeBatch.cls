global class AIShortCodeBatch implements Database.Batchable<SObject>, Database.Stateful {

    // Maintain state across batches
    Map<Id, Map<String, Integer>> customerPincodeMap = new Map<Id, Map<String, Integer>>();
    Map<Id, Integer> customerCounter = new Map<Id, Integer>();

    // START
    global Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator([
            SELECT Id, Customer__c, Customer__r.Name,
                   PINCODE__c, AI_short_code__c
            FROM AddressBook__c
            WHERE Customer__c != null 
            AND PINCODE__c != null
            ORDER BY Customer__c, CreatedDate
        ]);
    }

    // EXECUTE
    global void execute(Database.BatchableContext bc, List<SObject> scope) {

        List<AddressBook__c> records = (List<AddressBook__c>) scope;
        List<AddressBook__c> toUpdate = new List<AddressBook__c>();

        for (AddressBook__c addr : records) {

            // 🔴 EXTRA SAFETY (skip bad data)
            if (addr.Customer__c == null || addr.PINCODE__c == null) {
                System.debug('Skipping invalid record: ' + addr.Id);
                continue;
            }

            // 🔹 Prefix
            String accName = (addr.Customer__r != null) ? addr.Customer__r.Name : '';
            String prefix = generatePrefix(accName);

            // 🔹 Initialize Maps
            if (!customerPincodeMap.containsKey(addr.Customer__c)) {
                customerPincodeMap.put(addr.Customer__c, new Map<String, Integer>());
                customerCounter.put(addr.Customer__c, 1);
            }

            Map<String, Integer> pinMap = customerPincodeMap.get(addr.Customer__c);

            Integer seq;

            // 🔹 Same Pincode → Same Code
            if (pinMap.containsKey(addr.PINCODE__c)) {
                seq = pinMap.get(addr.PINCODE__c);
            } else {
                seq = customerCounter.get(addr.Customer__c);
                pinMap.put(addr.PINCODE__c, seq);
                customerCounter.put(addr.Customer__c, seq + 1);
            }

            // 🔹 Final Code
            String finalCode = prefix + String.valueOf(seq).leftPad(3, '0');

            addr.AI_short_code__c = finalCode;
            toUpdate.add(addr);
        }

        // 🔥 PARTIAL UPDATE (NO JOB FAILURE)
        if (!toUpdate.isEmpty()) {

            Database.SaveResult[] results = Database.update(toUpdate, false);

            for (Integer i = 0; i < results.size(); i++) {
                if (!results[i].isSuccess()) {
                    for (Database.Error err : results[i].getErrors()) {
                        System.debug('❌ Failed Record: ' + toUpdate[i].Id);
                        System.debug('Error: ' + err.getMessage());
                    }
                }
            }
        }
    }

    global void finish(Database.BatchableContext bc) {
        System.debug('Batch Completed Successfully');
    }

    // 🔹 PREFIX LOGIC
    private static String generatePrefix(String name) {

        if (String.isBlank(name)) return 'XXX';

        String cleaned = name.replaceAll('[^A-Za-z]', '').toUpperCase();

        if (cleaned.length() >= 3) {
            return cleaned.substring(0, 3);
        } else {
            return cleaned.rightPad(3, 'X');
        }
    }
}