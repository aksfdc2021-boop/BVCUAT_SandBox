public with sharing class OneCustomerAddressDuplicateProcessor {

    public static void processCustomer(Id accountId){

        if(accountId == null) return;

        Id shippingRT =
            Schema.SObjectType.AddressBook__c
            .getRecordTypeInfosByDeveloperName()
            .get('Shipping')
            .getRecordTypeId();

        List<AddressBook__c> addrs = [
            SELECT Id, Name, City__c, Pincode__c,
                   AI_short_code__c, Is_Active__c, Customer__c
            FROM AddressBook__c
            WHERE Customer__c = :accountId
            AND RecordTypeId = :shippingRT
            AND Is_Active__c = true
            AND City__c != null
            AND Pincode__c != null
        ];

        if(addrs.size() <= 1) return;

        Map<Id,String> normalized = new Map<Id,String>();

        for(AddressBook__c a : addrs){
            normalized.put(a.Id, normalize(a.Name));
        }

        Set<Id> visited   = new Set<Id>();
        Set<Id> duplicateIds = new Set<Id>();

        Integer cluster = 1;

        for(Integer i = 0; i < addrs.size(); i++){

            AddressBook__c base = addrs[i];

            if(visited.contains(base.Id)) continue;

            List<AddressBook__c> dupGroup = new List<AddressBook__c>();
            dupGroup.add(base);

            for(Integer j = i + 1; j < addrs.size(); j++){

                AddressBook__c comp = addrs[j];

                if(visited.contains(comp.Id)) continue;

                Integer dist = levenshtein(
                    normalized.get(base.Id),
                    normalized.get(comp.Id)
                );

                if(dist <= 5){
                    dupGroup.add(comp);
                }
            }

            if(dupGroup.size() > 1){

                String code = 'AI-' + String.valueOf(cluster).leftPad(3,'0');

                for(AddressBook__c r : dupGroup){
                    visited.add(r.Id);
                    duplicateIds.add(r.Id);
                    r.AI_short_code__c = code;
                }

                cluster++;
            }
        }

        for(AddressBook__c addr : addrs){

            if(addr.AI_short_code__c != null) continue;

            if(!duplicateIds.contains(addr.Id)){
                addr.AI_short_code__c = 'UNIQUE-' + addr.Id;
            }
        }

        if(!addrs.isEmpty()){

            Database.SaveResult[] results = Database.update(addrs, false);

            for(Database.SaveResult sr : results){
                if(!sr.isSuccess()){
                    for(Database.Error err : sr.getErrors()){
                        System.debug('Update failed: ' + err.getMessage());
                    }
                }
            }
        }
    }

    private static String normalize(String s){

        if(String.isBlank(s)) return '';

        s = s.toLowerCase();
        s = s.replaceAll('[^a-z0-9 ]', '');
        s = s.replaceAll('\\s+', '');

        return s;
    }

    private static Integer levenshtein(String a, String b){

        Integer lenA = a.length();
        Integer lenB = b.length();

        List<List<Integer>> dp = new List<List<Integer>>();

        for(Integer i = 0; i <= lenA; i++){
            List<Integer> row = new List<Integer>();
            for(Integer j = 0; j <= lenB; j++){
                row.add(0);
            }
            dp.add(row);
        }

        for(Integer i = 0; i <= lenA; i++)
            dp[i][0] = i;

        for(Integer j = 0; j <= lenB; j++)
            dp[0][j] = j;

        for(Integer i = 1; i <= lenA; i++){
            for(Integer j = 1; j <= lenB; j++){

                Integer cost =
                    (a.substring(i-1, i) == b.substring(j-1, j)) ? 0 : 1;

                dp[i][j] = Math.min(
                    Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1),
                    dp[i-1][j-1] + cost
                );
            }
        }

        return dp[lenA][lenB];
    }
}