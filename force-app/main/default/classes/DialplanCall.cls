public class DialplanCall {

    @AuraEnabled
    public static String makeCallOut(Id recordId) {
        return makeCall(recordId);
    }

    // Main method (synchronous for LWC response)
    public static String makeCall(Id recordId) {
        String result=null;
        try {
            // Fetch record (change object if needed)
            
            String objectName = recordId.getSObjectType().getDescribe().getName();            
            String agentNumber = '7892239766';
            String destinationNumber='8019176437';
            if(objectName=='Delivery__c')
            {
                Delivery__c Del = [SELECT Id, Consignee_Contact__c,Agent_Number__c FROM Delivery__c WHERE Id = :recordId LIMIT 1];
                
                if (String.isBlank(Del.Consignee_Contact__c)) {
                    throw new AuraHandledException('Consignee_Contact__c is missing');
                }
                if(Del.Agent_Number__c!=null && Del.Agent_Number__c!=null)
                {
                    agentNumber = Del.Agent_Number__c;
                    agentNumber = agentNumber.replaceAll('[^0-9]', '');
                }                 
                destinationNumber = Del.Consignee_Contact__c; 
                destinationNumber = destinationNumber.replaceAll('[^0-9]', '');
            }
            
            if(objectName=='Pickup__c')
            {
               Pickup__c pk = [select Id,Name, Agent_Number__c,Shipper_Mobile__c from Pickup__c where Id=:recordId limit 1];
               if (String.isBlank(pk.Shipper_Mobile__c)) {
                    throw new AuraHandledException('Shipper_Mobile__c is missing');
                } 
               if(pk.Agent_Number__c!=null && pk.Agent_Number__c!=null)
                {
                    agentNumber = pk.Agent_Number__c;
                    agentNumber = agentNumber.replaceAll('[^0-9]', '');
                } 
                destinationNumber = pk.Shipper_Mobile__c; 
                destinationNumber = destinationNumber.replaceAll('[^0-9]', '');
                
            }
             System.debug('48 agentNumber :'+agentNumber);
            System.debug('49 destinationNumber :'+destinationNumber);
			Callouts__mdt config = Callouts__mdt.getInstance('SmartfloCall');
            Http http = new Http();
            HttpRequest req = new HttpRequest();

            req.setEndpoint(config.endpoint__c);
            req.setMethod(config.method__c);
			String authKey= config.authkey1__c+config.authkey2__c;
            req.setHeader('Accept', 'application/json');
            req.setHeader('Content-Type', 'application/json');
            req.setHeader('Authorization', authKey); // shorten in real code

            Map<String, Object> body = new Map<String, Object>{
                'async' => 1,
                'agent_number' => agentNumber,
                'destination_number' => destinationNumber
            };
			System.debug('body: ' + body);
            req.setBody(JSON.serialize(body));
			System.debug('req: ' + req);
            HttpResponse res = http.send(req);
			System.debug('Status Code: ' + res.getStatusCode());
            System.debug('Response Body: ' + res.getBody());
            if (res.getStatusCode() == 200 || res.getStatusCode() == 201) {
                result = res.getBody();
               // return res.getBody();
            } else {
                result = res.getBody();
                //throw new AuraHandledException('Call failed: ' + res.getBody());
            }

        } catch (Exception e) {
            result = e.getMessage();
            //throw new AuraHandledException(e.getMessage());
        }
        return result;
    }
}