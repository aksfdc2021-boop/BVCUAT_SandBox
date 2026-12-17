public with sharing class ConsumptionDashboardController {

   
    public class DashboardResponse {
        @AuraEnabled public List<AccountWrapper> records = new List<AccountWrapper>();
        @AuraEnabled public Integer total = 0;
        @AuraEnabled public Integer excess = 0;
        @AuraEnabled public Integer above90 = 0;
        @AuraEnabled public Integer medium = 0;
        @AuraEnabled public Integer low = 0;
    }

    public class AccountWrapper {
        @AuraEnabled public Id id;
        @AuraEnabled public String name;
        @AuraEnabled public String ownerName;
        @AuraEnabled public Decimal consumption;
        @AuraEnabled public String category;

      
        @AuraEnabled public String taskStatus;
        @AuraEnabled public Boolean isTaskOpen;
        @AuraEnabled public String statusClass;

      
        @AuraEnabled public String taskSubject;
        @AuraEnabled public Date taskDueDate;
        @AuraEnabled public String taskActualStatus;

       
        @AuraEnabled public Boolean needsTask;
    }

  
    @AuraEnabled(cacheable=true)
    public static DashboardResponse getData(String searchKey, String categoryFilter) {

        Id currentUserId = UserInfo.getUserId();
        String likeKey = '%' + (searchKey == null ? '' : searchKey) + '%';

      
        List<Account> accs = [
            SELECT Id, Name, Owner.Name, OwnerId, of_Contract_Consumption__c
            FROM Account
            WHERE of_Contract_Consumption__c != NULL
            AND Customer_Status__c = 'Active'
            AND OwnerId = :currentUserId
            AND Name LIKE :likeKey
            LIMIT 1000
        ];

       
        Map<Id, Task> accountTaskMap = new Map<Id, Task>();

        for (Task t : [
            SELECT Id, WhatId, Subject, Status, ActivityDate
            FROM Task
            WHERE WhatId IN :accs
            AND Subject = 'Customer Visit / Follow-up'
            AND Status != 'Completed'
        ]) {
            if (t.WhatId != null && !accountTaskMap.containsKey(t.WhatId)) {
                accountTaskMap.put(t.WhatId, t);
            }
        }

        DashboardResponse res = new DashboardResponse();

        for (Account a : accs) {

            Decimal val = a.of_Contract_Consumption__c;
            String cat;

            if (val > 100) {
                cat = 'Excess';
                res.excess++;
            } else if (val >= 90) {
                cat = 'Above 90%';
                res.above90++;
            } else if (val >= 50) {
                cat = 'Medium';
                res.medium++;
            } else {
                cat = 'Low';
                res.low++;
            }

        
            if (String.isNotBlank(categoryFilter) && categoryFilter != cat) {
                continue;
            }

            AccountWrapper w = new AccountWrapper();
            w.id = a.Id;
            w.name = a.Name;
            w.ownerName = a.Owner.Name;
            w.consumption = val;
            w.category = cat;

          
            Task existingTask = accountTaskMap.get(a.Id);

            if (existingTask != null) {

                w.taskStatus = 'Open Task';
                w.isTaskOpen = true;
                w.statusClass = 'slds-text-color_error';

                w.taskSubject = existingTask.Subject;
                w.taskDueDate = existingTask.ActivityDate;
                w.taskActualStatus = existingTask.Status;

                w.needsTask = false;

            } else {

                w.taskStatus = 'Needs Task';
                w.isTaskOpen = false;
                w.statusClass = 'slds-text-color_success';

                w.taskSubject = '-';
                w.taskDueDate = null;
                w.taskActualStatus = 'Not Created';

                w.needsTask = true;
            }

            res.records.add(w);
        }

        res.total = res.records.size();
        return res;
    }

   
    @AuraEnabled
    public static void createTasks(List<Id> accountIds) {

        if (accountIds == null || accountIds.isEmpty()) return;

       
        Set<Id> alreadyHasTask = new Set<Id>();

        for (Task t : [
            SELECT WhatId
            FROM Task
            WHERE WhatId IN :accountIds
            AND Subject = 'Customer Visit / Follow-up'
            AND Status != 'Completed'
        ]) {
            if (t.WhatId != null) {
                alreadyHasTask.add(t.WhatId);
            }
        }

        List<Account> accs = [
            SELECT Id, OwnerId
            FROM Account
            WHERE Id IN :accountIds
        ];

        List<Task> tasks = new List<Task>();

        for (Account acc : accs) {

         
            if (alreadyHasTask.contains(acc.Id)) continue;

            Task t = new Task();
            t.WhatId = acc.Id;
            t.OwnerId = acc.OwnerId;
            t.Subject = 'Customer Visit / Follow-up';
            t.Status = 'Not Started';
            t.Priority = 'Normal';
            t.ActivityDate = Date.today().addDays(2);

            tasks.add(t);
        }

        if (!tasks.isEmpty()) {
            insert tasks;
        }
    }

  
    public static void createTasksForAutomation() {

        List<Account> accs = [
            SELECT Id, OwnerId
            FROM Account
            WHERE of_Contract_Consumption__c != NULL
            AND Customer_Status__c = 'Active'
        ];

      
        Set<Id> accountWithTasks = new Set<Id>();

        for (Task t : [
            SELECT WhatId
            FROM Task
            WHERE WhatId IN :accs
            AND Subject = 'Customer Visit / Follow-up'
            AND Status != 'Completed'
        ]) {
            if (t.WhatId != null) {
                accountWithTasks.add(t.WhatId);
            }
        }

        List<Task> tasks = new List<Task>();

        for (Account acc : accs) {

           
            if (accountWithTasks.contains(acc.Id)) continue;

            Task t = new Task();
            t.WhatId = acc.Id;
            t.OwnerId = acc.OwnerId;
            t.Subject = 'Customer Visit / Follow-up';
            t.Status = 'Not Started';
            t.Priority = 'Normal';
            t.ActivityDate = Date.today().addDays(2);

            tasks.add(t);
        }

        if (!tasks.isEmpty()) {
            insert tasks;
        }
    }
}