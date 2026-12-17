global class AddressShortCodeBatch implements Database.Batchable<SObject>, Database.Stateful {

    Map<String, List<AddressBook__c>> addressMap = new Map<String, List<AddressBook__c>>();
    Integer counter = 1;

    global Database.QueryLocator start(Database.BatchableContext bc) {

        return Database.getQueryLocator(
            'SELECT Id, Customer__c, CITY__c, PINCODE__c, AI_short_code__c ' +
            'FROM AddressBook__c ' +
            'WHERE RecordType.DeveloperName = \'Shipping\' ' +
            'AND CITY__c != NULL ' +
            'AND PINCODE__c != NULL'
        );
    }

    global void execute(Database.BatchableContext bc, List<AddressBook__c> scope) {

        for(AddressBook__c addr : scope){

            String key = addr.Customer__c + '-' + addr.CITY__c + '-' + addr.PINCODE__c;

            if(!addressMap.containsKey(key)){
                addressMap.put(key, new List<AddressBook__c>());
            }

            addressMap.get(key).add(addr);
        }
    }

    global void finish(Database.BatchableContext bc) {

        List<AddressBook__c> updates = new List<AddressBook__c>();

        for(String key : addressMap.keySet()){

            List<AddressBook__c> records = addressMap.get(key);

            if(records.size() > 1){

                String code = 'AI-' + String.valueOf(counter).leftPad(3,'0');

                for(AddressBook__c rec : records){
                    rec.AI_short_code__c = code;
                    updates.add(rec);
                }

                counter++;

            }else{

                AddressBook__c single = records[0];
                single.AI_short_code__c = 'UNIQUE';
                updates.add(single);
            }
        }

        if(!updates.isEmpty()){
            update updates;
        }

        System.debug('Total updated: ' + updates.size());
    }
}