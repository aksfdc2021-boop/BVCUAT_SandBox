({
	doInit : function(component, event, helper) {
		 var recordId = component.get('v.recordId'); 
	},
    
    closeModal : function(component, event, helper) {
        $A.get("e.force:closeQuickAction").fire();
    }

})