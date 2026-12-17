public class AddressDuplicateBatchMaha implements Database.Batchable<SObject>, Database.Stateful {

    public Database.QueryLocator start(Database.BatchableContext bc) {

        return Database.getQueryLocator([
            SELECT Id, ADDRESS1__c, ADDRESS2__c, STATE__c, PINCODE__c, AI_short_code__c
            FROM AddressBook__c
            WHERE STATE__c = 'Maharashtra'
            AND PINCODE__c != null
            AND RecordType.DeveloperName = 'Shipping'
        ]);
    }

    public void execute(Database.BatchableContext bc, List<AddressBook__c> scope) {

        // Group records by PINCODE
        Map<String, List<AddressBook__c>> pincodeMap = new Map<String, List<AddressBook__c>>();

        for (AddressBook__c rec : scope) {

            if (!pincodeMap.containsKey(rec.PINCODE__c)) {
                pincodeMap.put(rec.PINCODE__c, new List<AddressBook__c>());
            }
            pincodeMap.get(rec.PINCODE__c).add(rec);
        }

        List<AddressBook__c> toUpdate = new List<AddressBook__c>();

        for (String pin : pincodeMap.keySet()) {

            List<AddressBook__c> groupList = pincodeMap.get(pin);

            if (groupList.size() > 1) {

                for (AddressBook__c rec : groupList) {
                    rec.AI_short_code__c = '001'; // duplicate marker
                    // Optional bypass flag if you create one
                    // rec.Bypass_Flow__c = true;
                    toUpdate.add(rec);
                }
            }
        }

        if (!toUpdate.isEmpty()) {
            update toUpdate;
        }
    }

    public void finish(Database.BatchableContext bc) {
        System.debug('Batch Processing Completed');
    }
}