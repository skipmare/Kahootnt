config_data = dict()                            # dictionary to store configuration data

# Database settings
config_data['db_username'] = 'app'        # The database user
config_data['db_password'] = 'app'                 # The database password
config_data['db_host'] = 'localhost'            # The database host
config_data['db_port'] = '5432'                 # The database port
config_data['db_name'] = 'library'              # name of the database
# Mail settings
config_data['MAIL_SERVER']="smtp.gmail.com"
config_data['MAIL_PORT'] = 465
config_data['MAIL_USERNAME'] = "kahootnt.noreply@gmail.com"
config_data['MAIL_DEFAULT_SENDER'] = "kahootnt.noreply@gmail.com"
config_data['MAIL_PASSWORD'] = "zrro etls tesd gngm"
config_data['MAIL_USE_TLS'] = False
config_data['MAIL_USE_SSL'] = True
# Global API settings
config_data['app_name'] = 'Personal Library'    # name of the application
config_data['interface'] = ""                   # name of the current interface