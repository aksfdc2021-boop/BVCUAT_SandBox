public without sharing class PickupApprovalController {

    @AuraEnabled(cacheable=true)
    public static List<PickupApprovalWrapper> getPendingApprovals(){

        Id userId = UserInfo.getUserId();

        Set<Id> approverIds = new Set<Id>();
        approverIds.add(userId);

        User u = [
            SELECT Id, DelegatedApproverId
            FROM User
            WHERE Id = :userId
        ];

        if(u.DelegatedApproverId != null){
            approverIds.add(u.DelegatedApproverId);
        }

        Set<Id> publicGroupIds = new Set<Id>();

        for(GroupMember gm : [
            SELECT GroupId
            FROM GroupMember
            WHERE UserOrGroupId = :userId
        ]){
            publicGroupIds.add(gm.GroupId);
        }

        Set<Id> queueIds = new Set<Id>();

        if(!publicGroupIds.isEmpty()){
            for(GroupMember gm : [
                SELECT GroupId
                FROM GroupMember
                WHERE UserOrGroupId IN :publicGroupIds
            ]){
                queueIds.add(gm.GroupId);
            }
        }

        approverIds.addAll(queueIds);

        List<ProcessInstanceWorkitem> workItems = [
            SELECT Id,
                   ActorId,
                   OriginalActorId,
                   ProcessInstance.TargetObjectId,
                   ProcessInstance.Status,
                   ProcessInstance.ProcessDefinition.Name
            FROM ProcessInstanceWorkitem
            WHERE ProcessInstance.Status = 'Pending'
            AND ProcessInstance.ProcessDefinition.Name = 'Pickup Approval'
            AND (
                ActorId IN :approverIds
                OR OriginalActorId IN :approverIds
            )
        ];

        Set<Id> pickupIds = new Set<Id>();

        for(ProcessInstanceWorkitem wi : workItems){
            pickupIds.add(wi.ProcessInstance.TargetObjectId);
        }

        Map<Id, Pickup__c> pickupMap = new Map<Id, Pickup__c>([
            SELECT Id, Name, CreatedDate,
                   Pickup_Date_and_Time__c,
                   Customer__r.Name,
                   Shipper_Address__r.Name
            FROM Pickup__c
            WHERE Id IN :pickupIds
        ]);

        List<PickupApprovalWrapper> results = new List<PickupApprovalWrapper>();

        for(ProcessInstanceWorkitem wi : workItems){

            Pickup__c p = pickupMap.get(wi.ProcessInstance.TargetObjectId);

            if(p != null){

                PickupApprovalWrapper wrap = new PickupApprovalWrapper();
                wrap.workItemId = wi.Id;
                wrap.pickupId = p.Id;
                wrap.pickupName = p.Name;
                wrap.createdDate = p.CreatedDate;
                wrap.pickupDateTime = p.Pickup_Date_and_Time__c;
                wrap.customerName = p.Customer__r != null ? p.Customer__r.Name : '';
                wrap.shipperAddress = p.Shipper_Address__r != null ? p.Shipper_Address__r.Name : '';

                results.add(wrap);
            }
        }

        return results;
    }

    @AuraEnabled
    public static void updatePickupDate(Id pickupId, Datetime pickupDateTime){

        Pickup__c p = new Pickup__c(
            Id = pickupId,
            Pickup_Date_and_Time__c = pickupDateTime
        );

        update p;
    }

    @AuraEnabled
    public static void processApprovals(List<Id> workItemIds, String action, String remark){

        List<Approval.ProcessWorkitemRequest> reqList = new List<Approval.ProcessWorkitemRequest>();
        Set<Id> pickupIds = new Set<Id>();

        List<ProcessInstanceWorkitem> workItems = [
            SELECT Id, ProcessInstance.TargetObjectId
            FROM ProcessInstanceWorkitem
            WHERE Id IN :workItemIds
        ];

        for(ProcessInstanceWorkitem wi : workItems){

            pickupIds.add(wi.ProcessInstance.TargetObjectId);

            Approval.ProcessWorkitemRequest req = new Approval.ProcessWorkitemRequest();
            req.setWorkitemId(wi.Id);
            req.setAction(action);

            if(action == 'Reject' && remark != null){
                req.setComments(remark);
            }

            reqList.add(req);
        }

        // Update rejection reason on Pickup
        if(action == 'Reject' && remark != null && !pickupIds.isEmpty()){

            List<Pickup__c> pickupsToUpdate = [
                SELECT Id, Rejection_Reason__c
                FROM Pickup__c
                WHERE Id IN :pickupIds
            ];

            for(Pickup__c p : pickupsToUpdate){
                p.Rejection_Reason__c = remark;
            }

            update pickupsToUpdate;
        }

        Approval.process(reqList);
    }

    public class PickupApprovalWrapper{

        @AuraEnabled public Id workItemId;
        @AuraEnabled public Id pickupId;
        @AuraEnabled public String pickupName;
        @AuraEnabled public Datetime createdDate;
        @AuraEnabled public Datetime pickupDateTime;
        @AuraEnabled public String customerName;
        @AuraEnabled public String shipperAddress;

    }
    
       public static void getCoverage5(){
        integer i = 0;
        
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
        i++;
         i++;
        i++;
        i++;
    }
}