public class IEShipLookupSyncHandler {

    public static void handleBeforeUpdate(List<Shipment__c> newList, Map<Id, Shipment__c> oldMap) {

        Set<Id> portIds     = new Set<Id>();
        Set<Id> hubIds      = new Set<Id>();
        Set<Id> addressIds  = new Set<Id>();
        Set<Id> agentIds    = new Set<Id>();
        Set<Id> accountIds  = new Set<Id>();

        // 🔹 Step 1: Collect changed lookup IDs
        for (Shipment__c sh : newList) {

            Shipment__c oldRec = oldMap.get(sh.Id);

            if (sh.Port_Code__c != null && sh.Port_Code__c != oldRec.Port_Code__c) {
                portIds.add(sh.Port_Code__c);
            }

            if (sh.Origin_Hub__c != null && sh.Origin_Hub__c != oldRec.Origin_Hub__c) {
                hubIds.add(sh.Origin_Hub__c);
            }

            if (sh.Consignee_Address_Book__c != null &&
                sh.Consignee_Address_Book__c != oldRec.Consignee_Address_Book__c) {

                addressIds.add(sh.Consignee_Address_Book__c);
            }

            if (sh.Agent_Code__c != null &&
                sh.Agent_Code__c != oldRec.Agent_Code__c) {

                agentIds.add(sh.Agent_Code__c);
            }

            if (sh.Billing_Account__c != null &&
                sh.Billing_Account__c != oldRec.Billing_Account__c) {

                accountIds.add(sh.Billing_Account__c);
            }
        }

        // 🔹 Step 2: Query Data

        Map<Id, Port__c> portMap = portIds.isEmpty() ? new Map<Id, Port__c>() :
            new Map<Id, Port__c>([
                SELECT Id, Port_Name__c, Country_Name__c
                FROM Port__c WHERE Id IN :portIds
            ]);

        Map<Id, Hub__c> hubMap = hubIds.isEmpty() ? new Map<Id, Hub__c>() :
            new Map<Id, Hub__c>([
                SELECT Id, Name, City__c
                FROM Hub__c WHERE Id IN :hubIds
            ]);

        Map<Id, Consignee_Address_Book__c> addressMap = addressIds.isEmpty() ? new Map<Id, Consignee_Address_Book__c>() :
            new Map<Id, Consignee_Address_Book__c>([
                SELECT Id, Name
                FROM Consignee_Address_Book__c WHERE Id IN :addressIds
            ]);

        Map<Id, Agent__c> agentMap = agentIds.isEmpty() ? new Map<Id, Agent__c>() :
            new Map<Id, Agent__c>([
                SELECT Id, Name
                FROM Agent__c WHERE Id IN :agentIds
            ]);

        Map<Id, Account> accountMap = accountIds.isEmpty() ? new Map<Id, Account>() :
            new Map<Id, Account>([
                SELECT Id, GSTIN__c
                FROM Account WHERE Id IN :accountIds
            ]);

        // 🔹 Step 3: Assign Values

        for (Shipment__c sh : newList) {

            Shipment__c oldRec = oldMap.get(sh.Id);

            // 🔸 Port
            if (sh.Port_Code__c != null &&
                sh.Port_Code__c != oldRec.Port_Code__c &&
                portMap.containsKey(sh.Port_Code__c)) {

                Port__c p = portMap.get(sh.Port_Code__c);
                sh.Port_Name__c = p.Port_Name__c;
                sh.Country__c   = p.Country_Name__c;
            }

            // 🔸 Hub
            if (sh.Origin_Hub__c != null &&
                sh.Origin_Hub__c != oldRec.Origin_Hub__c &&
                hubMap.containsKey(sh.Origin_Hub__c)) {

                Hub__c h = hubMap.get(sh.Origin_Hub__c);
                //sh.Origin__c = h.City__c; // adjust if needed
            }

            // 🔸 Consignee Address
            if (sh.Consignee_Address_Book__c != null &&
                sh.Consignee_Address_Book__c != oldRec.Consignee_Address_Book__c &&
                addressMap.containsKey(sh.Consignee_Address_Book__c)) {

                sh.Consignee_Address_Name__c =
                    addressMap.get(sh.Consignee_Address_Book__c).Name;
            }

            // 🔸 Agent
            if (sh.Agent_Code__c != null &&
                sh.Agent_Code__c != oldRec.Agent_Code__c &&
                agentMap.containsKey(sh.Agent_Code__c)) {

                sh.Agent_Name__c =
                    agentMap.get(sh.Agent_Code__c).Name;
            }

            // 🔸 Billing Account
            if (sh.Billing_Account__c != null &&
                sh.Billing_Account__c != oldRec.Billing_Account__c &&
                accountMap.containsKey(sh.Billing_Account__c)) {

                sh.Bill_To_GSTIN__c =
                    accountMap.get(sh.Billing_Account__c).GSTIN__c;
            }
        }
    }
}