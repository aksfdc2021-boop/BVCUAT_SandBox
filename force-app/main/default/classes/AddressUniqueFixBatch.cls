global class AddressUniqueFixBatch implements Database.Batchable<SObject>{

    global Database.QueryLocator start(Database.BatchableContext bc){

        return Database.getQueryLocator([
            SELECT Id, Customer__c, AI_short_code__c
            FROM AddressBook__c
            WHERE RecordType.DeveloperName = 'Shipping'
            AND AI_short_code__c = NULL
        ]);

    }

    global void execute(Database.BatchableContext bc, List<AddressBook__c> scope){

        Set<Id> custIds = new Set<Id>();

        for(AddressBook__c a : scope){
            custIds.add(a.Customer__c);
        }

        Map<Id,Integer> custCount = new Map<Id,Integer>();

        for(AggregateResult ar : [
            SELECT Customer__c custId, COUNT(Id) cnt
            FROM AddressBook__c
            WHERE Customer__c IN :custIds
            AND RecordType.DeveloperName = 'Shipping'
            GROUP BY Customer__c
        ]){
            custCount.put((Id)ar.get('custId'), (Integer)ar.get('cnt'));
        }

        List<AddressBook__c> updates = new List<AddressBook__c>();

        for(AddressBook__c addr : scope){

            if(custCount.containsKey(addr.Customer__c) && custCount.get(addr.Customer__c) == 1){
                addr.AI_short_code__c = 'UNIQUE';
                updates.add(addr);
            }

        }

        if(!updates.isEmpty()){
            Database.update(updates,false);
        }

    }

    global void finish(Database.BatchableContext bc){
        System.debug('Unique address fix completed');
    }
}